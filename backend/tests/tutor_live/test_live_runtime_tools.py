import asyncio
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock
from app.services.live_runtime_tools import WATCH, LiveRuntimeTools, CombinedLiveTools, parse_runtime_spec, runtime_tool, RUNTIME_INSTRUCTION


def packet(revision=1):
    return {"sessionEpoch": "test", "revision": revision, "visibleRevision": revision, "instanceId": "mounted",
            "task": {"itemId": "one"}, "choices": [{"actionId": f"test/{revision}/0", "action": {"type": "point", "targetId": "start"}}]}


class RuntimeToolsTest(IsolatedAsyncioTestCase):
    async def test_workspace_parameters_preserve_ticket_scope_and_are_not_code(self):
        state = packet()
        state['choices'][0]['action'] = {'type': 'workspace', 'operation': 'demonstrate'}
        self.bridge.update(state)
        await self.bridge.call(self.call(targets=['object-0', 'object-2']))
        self.assertEqual(self.events[-1]['command']['action'], {
            'type': 'workspace', 'operation': 'demonstrate', 'input': {'targets': ['object-0', 'object-2']}})
        self.assertEqual(self.events[-1]['command']['expectedRevision'], 1)

    async def test_workspace_lever_travels_as_input_and_is_bounded(self):
        state = packet()
        state['choices'][0]['action'] = {'type': 'workspace', 'operation': 'pull_lever'}
        self.bridge.update(state)
        for n, bad in enumerate([{'lever': ''}, {'lever': 3}, {'lever': 'x' * 201}, {'lever': 'hops', 'targets': ['a']}]):
            await self.bridge.call(self.call(f'bad{n}', **bad))
            self.assertEqual(self.replies[-1].response['status'], 'invalid')
        self.assertFalse(self.events)
        await self.bridge.call(self.call(lever='numbered_hops'))
        self.assertEqual(self.events[-1]['command']['action'], {
            'type': 'workspace', 'operation': 'pull_lever', 'input': {'lever': 'numbered_hops'}})

    async def test_a_lever_result_says_what_to_say_about_it(self):
        for n, (practice, want) in enumerate([(None, 'where to look'), ({'returnsTo': 'one'}, 'An easier one')]):
            state = packet(1 + 2 * n)
            state['choices'][0]['action'] = {'type': 'workspace', 'operation': 'pull_lever'}
            self.bridge.update(state)
            await self.bridge.call(SimpleNamespace(id=f'l{n}', name='perform_runtime_action', args={'actionId': f'test/{1 + 2 * n}/0', 'lever': 'hops'}))
            after = packet(2 + 2 * n)
            after['task'].update(phase='working', workspace={'progression': 'observer', **({'practice': practice} if practice else {})})
            await self.bridge.result({'commandId': f'l{n}', 'status': 'visible', 'state': after})
            self.assertIn(want, self.replies[-1].response['forYourNextReply'])

    async def test_non_workspace_action_cannot_receive_parameters(self):
        await self.bridge.call(self.call(utterance='three'))
        self.assertEqual(self.replies[-1].response['status'], 'invalid')
        self.assertFalse(self.events)

    async def test_workspace_rejects_unbounded_or_duplicate_targets(self):
        for n, targets in enumerate([['same', 'same'], ['x'] * 31, [1], '__proto__']):
            await self.bridge.call(self.call(str(n), targets=targets))
            self.assertEqual(self.replies[-1].response['status'], 'invalid')
        self.assertFalse(self.events)

    async def test_ticket_carries_original_scope_and_cannot_retarget_after_state_changes(self):
        call = SimpleNamespace(id='ticket', name='perform_runtime_action', args={'actionId': 'test/1/0'})
        await self.bridge.call(call)
        command = self.events[-1]['command']
        self.assertEqual((command['sessionEpoch'], command['instanceId'], command['itemId'], command['expectedRevision']), ('test', 'mounted', 'one', 1))
        await self.bridge.reset()
        newer = packet(2); newer['task']['itemId'] = 'two'
        self.bridge.update(newer)
        await self.bridge.call(SimpleNamespace(id='old-ticket', name='perform_runtime_action', args={'actionId': 'test/1/0'}))
        self.assertEqual(self.replies[-1].response['status'], 'stale')
        self.assertEqual(len([event for event in self.events if event['type'] == 'runtime_command']), 1)

    async def test_empty_host_can_connect_then_publish_its_real_mount(self):
        empty = {"sessionEpoch": "test", "revision": 0, "instanceId": None, "task": None, "status": "empty", "choices": []}
        spec = parse_runtime_spec({"sessionEpoch": "test", "initialState": empty}, activity_enabled=True)
        bridge = LiveRuntimeTools(AsyncMock(), AsyncMock(), spec)
        await bridge.call(self.call())
        self.assertEqual(bridge.reply.call_args.args[0].response['status'], 'stale')
        self.assertTrue(bridge.update(packet()))
        await bridge.call(self.call('mounted'))
        self.assertEqual(bridge.emit.call_args.args[0]['type'], 'runtime_command')
        await bridge.reset()

    async def test_combined_surface_routes_each_call_and_cancels_both(self):
        activity, runtime = AsyncMock(), AsyncMock()
        runtime.state = {'status': 'empty', 'task': None}
        combined = CombinedLiveTools(activity, runtime)
        runtime_call = self.call(); activity_call = SimpleNamespace(name='request_activity')
        await combined.call(runtime_call); await combined.call(activity_call)
        runtime.call.assert_awaited_once_with(runtime_call)
        activity.call.assert_awaited_once_with(activity_call)
        await combined.cancelled_by_model(['cancel']); await combined.reset()
        for bridge in (activity, runtime):
            bridge.cancelled_by_model.assert_awaited_once_with(['cancel'])
            bridge.reset.assert_awaited_once()

    async def test_runtime_prompt_preserves_the_scripted_judge(self):
        self.assertIn('judge owns answers and progression', RUNTIME_INSTRUCTION)
        self.assertNotIn('press Check answer', RUNTIME_INSTRUCTION)

    async def test_generated_start_cannot_replace_an_unfinished_runtime(self):
        activity = SimpleNamespace(call=AsyncMock())
        runtime = SimpleNamespace(state={**packet(), 'status': 'active'}, respond=AsyncMock())
        combined = CombinedLiveTools(activity, runtime)
        call = SimpleNamespace(id='replacement', name='request_activity', args={})
        await combined.call(call)
        activity.call.assert_not_awaited()
        self.assertEqual(runtime.respond.await_args.args[1], 'blocked')
        runtime.state = {**runtime.state, 'status': 'completed'}
        await combined.call(call)
        activity.call.assert_awaited_once_with(call)

    async def test_retired_fixture_connection_is_rejected(self):
        with self.assertRaisesRegex(ValueError, 'require an activity sandbox'):
            parse_runtime_spec({"sessionEpoch": "test", "initialState": packet()}, activity_enabled=False)

    async def test_retired_full_scope_command_and_malformed_args_are_rejected(self):
        legacy = {"sessionEpoch": "test", "instanceId": "mounted", "itemId": "one",
                  "expectedRevision": 1, "actionId": "test/1/0"}
        for index, args in enumerate([legacy, {}, None, [], 'test/1/0', {'actionId': 1}]):
            await self.bridge.call(SimpleNamespace(id=f'invalid-{index}', name='perform_runtime_action', args=args))
            self.assertEqual(self.replies[-1].response['status'], 'invalid')
        self.assertFalse(self.events)

    async def asyncSetUp(self):
        self.events, self.replies = [], []
        async def emit(event): self.events.append(event)
        async def reply(response): self.replies.append(response)
        self.bridge = LiveRuntimeTools(emit, reply, {"sessionEpoch": "test", "initialState": packet()}, timeout=.02)

    async def asyncTearDown(self):
        await self.bridge.reset()

    def call(self, id="c", **args):
        return SimpleNamespace(id=id, name="perform_runtime_action", args={
            "actionId": "test/1/0", **args})

    async def test_dispatches_exact_host_action_waits_for_visible(self):
        await self.bridge.call(self.call())
        command = self.events[-1]["command"]
        self.assertEqual(command["action"], {"type": "point", "targetId": "start"})
        self.assertEqual(command["expectedRevision"], 1)
        self.assertFalse(self.replies)
        self.assertFalse(await self.bridge.result({"commandId": "other", "status": "visible", "state": packet(2)}))
        self.assertFalse(await self.bridge.result({"commandId": "c", "status": "visible", "state": packet(1)}))
        self.assertTrue(await self.bridge.result({"commandId": "c", "status": "visible", "state": packet(2)}))
        self.assertEqual(self.replies[-1].response["status"], "visible")
        self.assertEqual(self.replies[-1].scheduling.value, "WHEN_IDLE")

    async def test_stale_and_unadvertised_actions_never_emit(self):
        await self.bridge.call(self.call(actionId="test/0/0"))
        self.assertEqual(self.replies[-1].response["status"], "stale")
        await self.bridge.call(self.call("d", actionId="invented"))
        self.assertEqual(self.replies[-1].response["status"], "stale")
        self.assertFalse(self.events)

    async def test_only_successful_runner_handoff_silences_tool_response(self):
        state = packet(); state['choices'][0]['responseSpeech'] = 'runner'
        self.bridge.update(state)
        await self.bridge.call(self.call())
        await self.bridge.result({'commandId': 'c', 'status': 'visible', 'state': packet(2)})
        self.assertEqual(self.replies[-1].scheduling.value, 'SILENT')
        state = packet(2); state['choices'][0]['responseSpeech'] = 'runner'
        self.bridge.update(state)
        await self.bridge.call(self.call('failed', actionId='test/2/0'))
        await self.bridge.result({'commandId': 'failed', 'status': 'failed', 'state': packet(2)})
        self.assertEqual(self.replies[-1].scheduling.value, 'WHEN_IDLE')

    async def test_duplicate_concurrent_timeout_and_late_receipt(self):
        await self.bridge.call(self.call())
        await self.bridge.call(self.call())
        self.assertEqual(len(self.events), 1)
        await self.bridge.call(self.call("d"))
        self.assertEqual(self.replies[-1].response["status"], "blocked")
        await asyncio.sleep(.04)
        self.assertEqual(self.events[-1]["type"], "runtime_cancelled")
        self.assertEqual(self.replies[-1].response["status"], "timeout")
        self.assertFalse(await self.bridge.result({"commandId": "c", "status": "visible", "state": packet(2)}))

    async def test_model_cancel_and_reset(self):
        await self.bridge.call(self.call())
        await self.bridge.cancelled_by_model(["c"])
        self.assertIsNone(self.bridge.pending)
        self.assertFalse(self.replies)
        await self.bridge.call(self.call("next"))
        await self.bridge.reset()
        self.assertIsNone(self.bridge.pending)

    async def test_packets_cannot_rewind_epoch_or_revision_and_visible_requires_paint(self):
        self.assertTrue(self.bridge.update(packet(2)))
        self.assertFalse(self.bridge.update(packet(1)))
        bad = packet(3); bad["sessionEpoch"] = "old"
        self.assertFalse(self.bridge.update(bad))
        await self.bridge.call(self.call(actionId="test/2/0"))
        bad = packet(3); bad["visibleRevision"] = None
        self.assertFalse(await self.bridge.result({"commandId": "c", "status": "visible", "state": bad}))

    async def test_config_and_nonblocking_declaration(self):
        self.assertEqual(runtime_tool().function_declarations[0].behavior.value, "NON_BLOCKING")
        schema = runtime_tool().function_declarations[0].parameters
        self.assertEqual(set(schema.properties), {'actionId', 'targets', 'lever'})
        self.assertEqual(schema.required, ['actionId'])
        spec = {"sessionEpoch": "test", "initialState": packet()}
        self.assertEqual(parse_runtime_spec(spec, activity_enabled=True), spec)
        for bad in [None, {}, {**spec, "extra": True}, {**spec, "sessionEpoch": "old"}]:
            with self.assertRaises(ValueError): parse_runtime_spec(bad, activity_enabled=True)

    async def test_move_tool_is_declared_only_when_enabled_and_relays_the_tutors_own_diagnosis(self):
        self.assertEqual([d.name for d in runtime_tool().function_declarations], ["perform_runtime_action"])
        options = {"deltas": ["re-represent", "contrast", "model-process", "illustrate"],
                   "representation": "ten-frame", "alternateRepresentations": ["counters", "fingers"]}
        spec = {"sessionEpoch": "test", "initialState": {**packet(), "moveOptions": options}, "teachingMoves": True}
        self.assertIn("compose_move", [d.name for d in runtime_tool(spec).function_declarations])
        events, replies = [], []
        async def emit(event): events.append(event)
        async def reply(response): replies.append(response)
        bridge = LiveRuntimeTools(emit, reply, parse_runtime_spec(spec, activity_enabled=True), picture_timeout=.02)
        args = {"obstacle": " does not see the empty spaces as a quantity ", "delta": "re-represent",
                "representation": "counters", "nextAction": " count the empty spaces out loud ",
                "values": [6, 4], "operation": "make-ten"}
        await bridge.call(SimpleNamespace(id="bad", name="compose_move", args={**args, "delta": "anything"}))
        self.assertEqual(replies[-1].response["status"], "invalid")
        # A delta the mounted primitive does not currently offer is refused with the ones that are.
        await bridge.call(SimpleNamespace(id="unavailable", name="compose_move", args={**args, "delta": "attend"}))
        self.assertEqual(replies[-1].response["status"], "blocked")
        await bridge.call(SimpleNamespace(id="move", name="compose_move", args=args))
        self.assertEqual(events[-1]["type"], "runtime_compose_move")
        # The four fields travel as the tutor wrote them; nothing here knows what a ten frame is.
        self.assertEqual(events[-1]["move"]["obstacle"], "does not see the empty spaces as a quantity")
        self.assertEqual(events[-1]["move"]["nextAction"], "count the empty spaces out loud")
        self.assertEqual(events[-1]["move"]["values"], [6, 4])
        self.assertEqual(events[-1]["move"]["operation"], "make-ten")
        self.assertEqual(events[-1]["scope"]["itemId"], "one")
        shown = {**packet(2), "moveOptions": None}
        self.assertTrue(await bridge.result({"commandId": "move", "status": "visible", "state": shown}))
        self.assertEqual(replies[-1].response["status"], "visible")
        # One detour per item: the host's refreshed state withdraws the lane, and so does the bridge.
        await bridge.call(SimpleNamespace(id="again", name="compose_move", args=args))
        self.assertEqual(replies[-1].response["status"], "blocked")
        # The default bridge never enabled moves.
        await self.bridge.call(SimpleNamespace(id="off", name="compose_move", args=args))
        self.assertEqual(self.replies[-1].response["status"], "invalid")

    async def test_lesson_demonstration_relays_the_need_and_honours_availability(self):
        """LA-15: the tutor's three strings travel verbatim; the packet's flag gates the lane."""
        ready = {**packet(), "canRequestDemonstration": True}
        spec = parse_runtime_spec({"sessionEpoch": "test", "initialState": ready, "demonstrations": True},
                                  activity_enabled=False, lesson_enabled=True)
        self.assertEqual([d.name for d in runtime_tool(spec).function_declarations],
                         ["go_to_activity", "observe_runtime", "request_demonstration", "perform_runtime_action"])
        events, replies = [], []
        async def emit(event): events.append(event)
        async def reply(response): replies.append(response)
        bridge = LiveRuntimeTools(emit, reply, spec, demonstration_timeout=.02)
        need = {"note": " said she always counts the first number "}
        await bridge.call(SimpleNamespace(id="bad", name="request_demonstration", args={"obstacle": "anything"}))
        self.assertEqual(replies[-1].response["status"], "invalid")
        await bridge.call(SimpleNamespace(id="demo", name="request_demonstration", args=need))
        self.assertEqual(events[-1]["type"], "runtime_request_demonstration")
        # The diagnosis is the browser's, from the activity's evidence; the tutor's note rides along.
        self.assertEqual(events[-1]["need"], {"note": "said she always counts the first number"})
        self.assertEqual(events[-1]["scope"], {"sessionEpoch": "test", "instanceId": "mounted", "itemId": "one", "expectedRevision": 1})
        shown = {**packet(2), "canRequestDemonstration": False}
        self.assertTrue(await bridge.result({"commandId": "demo", "status": "visible", "state": shown}))
        self.assertEqual(replies[-1].response["status"], "visible")
        # The host withdrew the lane (one detour per item), so the bridge refuses without a browser trip.
        await bridge.call(SimpleNamespace(id="again", name="request_demonstration", args=need))
        self.assertEqual(replies[-1].response["status"], "blocked")
        self.assertEqual(len(events), 1)
        # An authoring call that never lands times out and cancels in the browser.
        bridge.update({**packet(3), "canRequestDemonstration": True})
        await bridge.call(SimpleNamespace(id="slow", name="request_demonstration", args={}))
        self.assertEqual(events[-1]["need"], {})
        await asyncio.sleep(.05)
        self.assertEqual(events[-1], {"type": "runtime_cancelled", "commandId": "slow"})
        self.assertEqual(replies[-1].response["status"], "timeout")
        # A lesson that did not enable demonstrations never declares or relays the tool.
        plain = parse_runtime_spec({"sessionEpoch": "test", "initialState": ready}, activity_enabled=False, lesson_enabled=True)
        self.assertNotIn("request_demonstration", [d.name for d in runtime_tool(plain).function_declarations])
        off = LiveRuntimeTools(emit, reply, plain)
        await off.call(SimpleNamespace(id="off", name="request_demonstration", args=need))
        self.assertEqual(replies[-1].response["status"], "invalid")

    async def test_the_tutor_moves_the_lesson_page_to_a_listed_activity(self):
        """Pip leads (2026-12-27): go_to_activity moves the page; the switch that follows carries the opening."""
        spec = parse_runtime_spec({"sessionEpoch": "test", "initialState": packet()}, activity_enabled=False, lesson_enabled=True)
        events, replies = [], []
        async def emit(event): events.append(event)
        async def reply(response): replies.append(response)
        bridge = LiveRuntimeTools(emit, reply, spec, activities=["intro", "dive", "check"], current_activity="dive")
        for n, args in enumerate([{}, {"activityId": "nowhere"}, {"activityId": 3}, {"activityId": "check", "extra": 1}]):
            await bridge.call(SimpleNamespace(id=f"bad{n}", name="go_to_activity", args=args))
            self.assertEqual(replies[-1].response["status"], "invalid")
        self.assertIn("intro, dive, check", replies[-1].response["reason"])
        await bridge.call(SimpleNamespace(id="same", name="go_to_activity", args={"activityId": "dive"}))
        self.assertEqual(replies[-1].response["status"], "unchanged")
        self.assertFalse(events)
        await bridge.call(SimpleNamespace(id="go", name="go_to_activity", args={"activityId": "check"}))
        self.assertEqual(events, [{"type": "lesson_go_to", "instanceId": "check", "commandId": "go"}])
        self.assertEqual(replies[-1].response["status"], "moving")
        self.assertEqual(replies[-1].scheduling.value, "SILENT")
        # A sandbox runtime is no lesson: the tool is neither declared nor obeyed.
        sandbox = parse_runtime_spec({"sessionEpoch": "test", "initialState": packet()}, activity_enabled=True)
        self.assertNotIn("go_to_activity", [d.name for d in runtime_tool(sandbox).function_declarations])
        off = LiveRuntimeTools(emit, reply, sandbox, activities=["check"])
        await off.call(SimpleNamespace(id="off", name="go_to_activity", args={"activityId": "check"}))
        self.assertEqual(replies[-1].response["status"], "invalid")

    async def test_later_student_state_supersedes_an_older_visible_receipt(self):
        await self.bridge.call(self.call())
        self.bridge.update(packet(3))
        self.assertTrue(await self.bridge.result({"commandId": "c", "status": "visible", "state": packet(2)}))
        self.assertEqual(self.replies[-1].response["status"], "superseded")
        self.assertEqual(self.replies[-1].response["liveRuntime"]["revision"], 3)

    async def test_lesson_runtime_has_read_stream_without_activity_generation(self):
        spec = parse_runtime_spec({"sessionEpoch": "test", "initialState": packet()}, activity_enabled=False, lesson_enabled=True)
        names = [f.name for f in runtime_tool(spec).function_declarations]
        self.assertEqual(names, ["go_to_activity", "observe_runtime", "perform_runtime_action"])
        bridge = LiveRuntimeTools(AsyncMock(), AsyncMock(), spec)
        await bridge.call(SimpleNamespace(id="observe", name="observe_runtime", args={}))
        response = bridge.reply.call_args.args[0]
        self.assertTrue(response.will_continue)
        self.assertEqual(response.scheduling.value, "WHEN_IDLE")
        self.assertEqual(response.response["liveRuntime"], packet())
        newer = {**packet(2), "instanceId": "second"}
        self.assertTrue(bridge.update(newer))
        await bridge.publish_observation()
        response = bridge.reply.call_args.args[0]
        self.assertEqual(response.id, "observe")
        self.assertEqual(response.scheduling.value, "SILENT")
        self.assertEqual(response.response["liveRuntime"]["instanceId"], "second")
        bridge.emit.assert_not_called()
        await bridge.reset()
        # The screen is watched without being asked, from the start and after a reset.
        await bridge.publish_observation()
        response = bridge.reply.call_args.args[0]
        self.assertEqual((response.id, response.scheduling.value), (WATCH, "SILENT"))

    async def test_legacy_runtime_cannot_start_lesson_observation_stream(self):
        await self.bridge.call(SimpleNamespace(id="observe", name="observe_runtime", args={}))
        self.assertEqual(self.replies[-1].response["status"], "invalid")
