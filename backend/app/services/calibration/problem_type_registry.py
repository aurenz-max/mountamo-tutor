"""
Problem-Type Registry — Static Prior Beta Assignments

Maps (primitive_type, eval_mode) → prior β for the 1PL IRT model.
Beta represents item difficulty on the same 0–10 scale as student θ.

Lower β = easier item. Higher β = harder item.
Prior assignments follow the PRD §5.3 mode-to-difficulty mapping:
  Mode 1 (concrete manipulatives, full guidance) → β ≈ 1.5
  Mode 2 (pictorial with prompts)               → β ≈ 2.5
  Mode 3 (pictorial, reduced prompts)            → β ≈ 3.5
  Mode 4 (transitional symbolic/pictorial)       → β ≈ 5.0
  Mode 5 (fully symbolic, single operation)      → β ≈ 6.5
  Mode 6 (symbolic, multi-step/cross-concept)    → β ≈ 8.0
"""

from typing import Dict, Optional, Tuple

from ...config.discrimination_priors import (
    DEFAULT_DISCRIMINATION_PRIOR,
    get_discrimination_prior,
)


class PriorConfig:
    """Configuration for a single problem-type's prior difficulty."""

    def __init__(self, prior_beta: float, description: str = ""):
        self.prior_beta = prior_beta
        self.description = description


# =========================================================================
# Static Registry
# =========================================================================

PROBLEM_TYPE_REGISTRY: Dict[str, Dict[str, PriorConfig]] = {
    # Story Bridge L1 design priors; not empirically calibrated.
    "story-bridge": {
        "match_character":   PriorConfig(2.0, "Pictorial: match characters by evidence across two stories"),
        "match_setting":     PriorConfig(2.0, "Pictorial: compare two illustrated settings"),
        "venn_place":        PriorConfig(2.5, "Direct manipulation: place a detail in a guided three-region Venn"),
        "say_alike":         PriorConfig(3.0, "Spoken production: state a defensible character similarity"),
        "sequence_two":      PriorConfig(3.0, "Procedural sequencing: pair main events across two stories"),
        "say_different":     PriorConfig(3.5, "Spoken production: state a defensible character contrast"),
        "main_idea_compare": PriorConfig(4.0, "Cross-text inference: compare two simple story main ideas"),
    },
    # Story Ribbon L1 design priors; not empirically calibrated.
    "story-ribbon": {
        "tell_connected_account": PriorConfig(2.5, "Pictorial: connected chronological account, tense open"),
        "tell_present_account":   PriorConfig(3.0, "Spoken production: consistent present-time story"),
        "tell_future_account":    PriorConfig(3.5, "Spoken production: consistent future-time story"),
        "tell_past_account":      PriorConfig(3.5, "Spoken production: consistent past-time story"),
        "story_to_experience":    PriorConfig(4.0, "Cross-context: explain a story-to-world connection"),
        "listen_retell":          PriorConfig(3.0, "Listening: retell a heard 3-4 event story in order with order words"),
        "tell_own":               PriorConfig(4.5, "Open speech: tell an original or personal story, beginning to end"),
    },
    "you-and-me": {
        "describe_action": PriorConfig(2.5, "Spoken I/you from a named speaker's perspective"),
        "describe_independent_action": PriorConfig(3.5, "Bind myself/yourself to the actor of an independent action"),
    },
    # Design priors, not empirically calibrated. Copy/write feedback stays local.
    "letter-workshop": {
        "trace": PriorConfig(1.5, "Assisted letter tracing"),
        "copy": PriorConfig(3.5, "Copy beside model; provisional practice"),
        "write": PriorConfig(5.0, "Write from auditory cue; provisional practice"),
    },
    # -----------------------------------------------------------------
    # Multi-phase math primitives (per-mode β)
    # -----------------------------------------------------------------
    "ten-frame": {
        "build":     PriorConfig(1.5, "Concrete: place counters on frame"),
        "decompose": PriorConfig(2.0, "Concrete: partition a group into two colour groups, a different pair each time (K.OA.3)"),
        "build_pair": PriorConfig(2.1, "Concrete open build: make N from red and yellow counters on an empty frame, a different pair each time (K.OA.3)"),
        "build_teen": PriorConfig(2.0, "Concrete: place the ones beside a given ten to make 11-19 (K.NBT.1)"),
        "subitize":  PriorConfig(2.5, "Perceptual: flash count identification"),
        "decompose_teen": PriorConfig(3.0, "Concrete: find the ten inside a scattered teen group of 11-19 (K.NBT.1)"),
        "make_ten":  PriorConfig(3.5, "Strategy: decompose to make 10"),
        "operate":   PriorConfig(4.5, "Symbolic: addition/subtraction with frame"),
    },
    "number-line": {
        "identify":  PriorConfig(0.5, "Concrete: identify numbers on labeled 0-10 line"),
        "plot":      PriorConfig(1.5, "Concrete: place value on number line"),
        "jump":      PriorConfig(2.5, "Pictorial: show operation as movement"),
        "build_hops": PriorConfig(2.6, "Open build: choose your own hops from a start to a stated number, then a different way (1.OA/2.OA addition as movement)"),
        "order":     PriorConfig(3.5, "Pictorial: sequence multiple values"),
        "between":   PriorConfig(4.5, "Transitional: estimate between marks"),
    },
    "dot-plot": {
        "whole_number_plot": PriorConfig(1.5, "Concrete: plot given whole-number dataset on labeled line (CCSS 3.MD.B.4)"),
        "measure_and_plot":  PriorConfig(2.5, "Pictorial: measure visual rulers, then plot (CCSS 3.MD.B.4)"),
        "read_frequency":    PriorConfig(3.0, "Pictorial: identify most/least frequent value (CCSS 3.MD.B.3)"),
        "fractional_units":  PriorConfig(3.5, "Strategy: plot data with halves/quarters (CCSS 3.MD.B.4, 5.MD.B.2)"),
        "compute_stats":     PriorConfig(4.5, "Transitional: compute median/mode/range from a dot plot (CCSS 6.SP.B)"),
        "compare_datasets":  PriorConfig(5.5, "Transitional: compare two parallel dot plots (CCSS 7.SP.B)"),
    },
    "measure-lab": {
        "balance_predict":  PriorConfig(1.2, "K: predict heavier, then weigh it on a pan balance (K.MD.A.2)"),
        "capacity_predict": PriorConfig(1.6, "K: predict which container holds more, then fill both (K.MD.A.2)"),
        "pour_count":       PriorConfig(2.0, "K: fill a container with non-standard cups and count them (K.MD.A.1)"),
        "order_capacity":   PriorConfig(2.2, "K: order three identical containers least to most (K.MD.A.2)"),
        "fill_level":       PriorConfig(1.0, "K: empty or full; which of two identical containers has more or less (MEAS001-08-A, -08-B)"),
    },
    "counting-board": {
        "subitize_perceptual": PriorConfig(0.5, "Pre-K: flash 1-3 objects, identify via hand image"),
        "count":     PriorConfig(1.0, "Count objects on board"),
        "give_me_n": PriorConfig(1.5, "Count out a named number from a pile (K.CC.B.5)"),
        "build_n":   PriorConfig(1.6, "Open build: make a set of N on an empty scene, nothing drawn to count (K.CC.B.5)"),
        "name_numeral": PriorConfig(1.7, "Count a set of 0-10 and tap its numeral, an empty set as 0 (K.CC.A.3, K.CC.B.4a)"),
        "recount_moved": PriorConfig(1.8, "Same number after the set rearranges — conservation (K.CC.B.4b)"),
        "add_more":  PriorConfig(2.2, "Put more on the board and say how many altogether"),
        "take_away": PriorConfig(2.4, "Take some off the board and say how many are left"),
        "group":     PriorConfig(2.0, "Group objects by attribute"),
        "compare":   PriorConfig(2.5, "Compare groups"),
        "subitize":  PriorConfig(2.0, "Quick-count small groups"),
        "count_on":  PriorConfig(2.5, "Count on from a given number"),
    },
    "pattern-builder": {
        "copy":           PriorConfig(1.0, "Concrete: rebuild a shown pattern row token by token"),
        "extend":         PriorConfig(1.5, "Concrete: continue a given pattern"),
        "fill_gap":       PriorConfig(2.0, "Pictorial: place the token missing inside a pattern"),
        "identify_core":  PriorConfig(2.5, "Pictorial: find the repeating unit"),
        "translate":      PriorConfig(3.5, "Pictorial: transform representation"),
        "create":         PriorConfig(4.5, "Transitional: generate pattern from rule"),
        "find_rule":      PriorConfig(5.5, "Symbolic: discover underlying rule"),
    },
    "function-machine": {
        "observe":       PriorConfig(2.5, "Pictorial: watch input/output with rule visible"),
        "predict":       PriorConfig(3.0, "Pictorial: predict output for new input"),
        "discover_rule": PriorConfig(3.5, "Strategy: identify hidden function rule"),
        "create_rule":   PriorConfig(4.5, "Transitional: write rule for given I/O pairs"),
        "make_rule":     PriorConfig(4.0, "Open build: make your own rule for one input-output pair, then a different one"),
    },
    "coordinate-graph": {
        "plot_point":     PriorConfig(-1.0, "Student clicks correct grid intersection for given coordinates"),
        "read_point":     PriorConfig(-0.5, "Student identifies coordinates of displayed point from MC options"),
        "find_slope":     PriorConfig(0.5, "Student identifies slope from rise/run triangle and MC options"),
        "find_intercept": PriorConfig(1.0, "Student identifies y-intercept of drawn line from MC options"),
    },
    # -----------------------------------------------------------------
    # Single-mode math primitives (default β)
    # -----------------------------------------------------------------
    "balance-scale": {
        "equality":       PriorConfig(1.5, "Concrete: understand balance = equal"),
        "equality_hard":  PriorConfig(2.5, "Pictorial: subtraction missing-addend, sums 10-20"),
        "one_step":       PriorConfig(3.5, "Pictorial: solve single-operation equation"),
        "one_step_hard":  PriorConfig(4.5, "Transitional: one-step with multiply/divide"),
        "two_step_intro": PriorConfig(5.5, "Transitional: simple two-step, small positive coefficients"),
        "two_step":       PriorConfig(6.5, "Symbolic: solve multi-step equation"),
    },
    "base-ten-blocks": {
        "build_number":  PriorConfig(1.5, "Concrete: build number from blocks"),
        "build_two_ways": PriorConfig(2.0, "Open build: show a number with any blocks, then a different way (1.NBT.2a, 2.NBT.1a)"),
        "read_blocks":   PriorConfig(2.5, "Pictorial: identify number from blocks"),
        "regroup":       PriorConfig(3.5, "Strategy: trade between place values"),
        "operate":       PriorConfig(4.5, "Operations: add/subtract with blocks"),
    },
    "fraction-circles": {
        "touch_fraction": PriorConfig(1.25, "Pictorial: touch the fraction named aloud"),
        "identify":   PriorConfig(1.5, "Concrete: name the fraction shown"),
        "build":      PriorConfig(2.5, "Pictorial: shade slices to match fraction"),
        "compare":    PriorConfig(3.5, "Pictorial: compare two fractions visually"),
        "equivalent": PriorConfig(4.5, "Transitional: find equivalent fractions"),
        "build_equal": PriorConfig(4.6, "Open build: make an equal fraction with your own cut, not the given denominator (3.NF.A.3)"),
    },
    "regrouping-workbench": {
        "add_no_regroup":      PriorConfig(1.5, "Concrete: addition without carrying"),
        "subtract_no_regroup": PriorConfig(2.5, "Pictorial: subtraction without borrowing"),
        "add_regroup":         PriorConfig(3.5, "Strategy: addition with carrying"),
        "subtract_regroup":    PriorConfig(4.5, "Transitional: subtraction with borrowing"),
    },
    "percent-bar": {
        "identify_percent": PriorConfig(2.5, "Pictorial: find percentage of a number"),
        "find_part":        PriorConfig(3.0, "Pictorial: find a percent of a quantity, type the part in dollars"),
        "percent_remaining": PriorConfig(3.5, "Pictorial: discount/decrease problems (was find_part until 10-16)"),
        "percent_total":    PriorConfig(4.5, "Transitional: tax/tip/markup problems (was find_whole until 10-16)"),
        "find_whole":       PriorConfig(5.0, "Transitional: find the whole from a part and its percent"),
        "convert":          PriorConfig(5.5, "Symbolic: compare percentages across contexts"),
    },
    "fraction-bar": {
        "identify":     PriorConfig(1.5, "Concrete: identify unit fractions"),
        "build":        PriorConfig(2.5, "Pictorial: shade non-unit proper fractions"),
        "larger_denominators": PriorConfig(3.0, "Pictorial: name and shade fractions with denominators 4-12"),
        "compare":      PriorConfig(3.5, "Pictorial: compare two fractions on two bars (<, = or >)"),
        "add_subtract": PriorConfig(4.5, "Transitional: fractions in operation context"),
        "build_equal":  PriorConfig(4.6, "Pictorial: open build, an equal fraction on the bar your own way"),
    },
    "measurement-tools": {
        "measure":   PriorConfig(1.5, "Concrete: direct measurement with ruler"),
        "compare":   PriorConfig(2.5, "Pictorial: measure and compare objects"),
        "estimate":  PriorConfig(3.5, "Pictorial: measure with half-inch precision"),
        "convert":   PriorConfig(4.5, "Transitional: measure and convert between units"),
    },
    "length-lab": {
        "estimate_then_tile": PriorConfig(2.0, "K: estimate the unit count, then tile and count (K.MD.1)"),
        "two_unit_compare":   PriorConfig(3.0, "K: measure one object with two units, say which was needed more"),
        "measure_compare":    PriorConfig(2.8, "K: measure two objects with one unit, then compare by the counts (MEAS001-01-D, -05-F)"),
        "compare":        PriorConfig(1.5, "Direct visual comparison — which is longer/shorter"),
        "tile_and_count": PriorConfig(2.5, "Tile non-standard units and count"),
        "order":          PriorConfig(3.5, "Arrange 3 objects shortest to longest"),
        "indirect":       PriorConfig(4.5, "Transitive comparison via reference object"),
    },
    "compare-objects": {
        "identify_attribute": PriorConfig(1.0, "Identify measurable attributes of objects"),
        "compare_two":        PriorConfig(1.5, "Direct comparison of 2 objects on a named attribute"),
        "order_three":        PriorConfig(2.5, "Order 3 objects by a measurable attribute"),
        "non_standard":       PriorConfig(3.5, "Measure using non-standard units"),
    },
    "array-grid": {
        "build_array":    PriorConfig(1.5, "Concrete: build array with given dimensions"),
        "make_array":     PriorConfig(1.6, "Open build: make any array with N squares on an empty grid"),
        "count_array":    PriorConfig(2.5, "Pictorial: count total objects in array"),
        "multiply_array": PriorConfig(3.5, "Pictorial: write multiplication from array"),
    },
    "area-model": {
        "build_model": PriorConfig(1.5, "Concrete: construct area model from factors"),
        "find_area":   PriorConfig(2.5, "Pictorial: calculate partial products and total"),
        "perimeter":   PriorConfig(3.0, "Pictorial: find rectangle perimeter (CCSS 4.MD.3)"),
        "multiply":    PriorConfig(3.5, "Pictorial: multi-digit multiplication via model"),
        "factor":      PriorConfig(4.5, "Transitional: find factors from given area"),
    },
    # -----------------------------------------------------------------
    # Geometry — area primitives
    # -----------------------------------------------------------------
    "polygon-area-builder": {
        "decompose":                       PriorConfig(1.5, "Rearrange a parallelogram into a rectangle; find base x height (conservation of area)."),
        "build_area":                      PriorConfig(1.6, "Open build: shade unit squares on an empty grid into one shape with a stated area, then a different shape with the same area (3.MD.C.5-6)."),
        "build_perimeter":                 PriorConfig(2.4, "Open build: shade unit squares on an empty grid into one shape with a stated perimeter, then a different shape with the same perimeter (3.MD.D.8)."),
        "find_area_triangle_parallelogram": PriorConfig(2.5, "Compute area of a triangle (1/2 * b * h) or parallelogram (b * h) from labels."),
        "find_area_trapezoid":             PriorConfig(3.5, "Trapezoid area via average-of-bases 1/2 * (b1 + b2) * h."),
        "composite_area":                  PriorConfig(4.5, "Decompose an irregular figure into known rectangles and sum."),
        "coordinate_polygon":              PriorConfig(5.5, "Find a polygon's area from its vertex coordinates."),
    },
    "circle-explorer": {
        "discover_pi":   PriorConfig(2.0, "Estimate C / d across circles and recognize the constant pi ~ 3.14."),
        "circumference": PriorConfig(3.0, "Find circumference from radius or diameter (C = 2 * pi * r = pi * d)."),
        "area":          PriorConfig(4.0, "Find the area of a circle from its radius (A = pi * r^2)."),
        "reverse":       PriorConfig(5.0, "Work backward: find the radius given the circumference or area."),
        "composite":     PriorConfig(5.5, "Semicircle area/perimeter and circle-in-square composite figures."),
    },
    "angle-workshop": {
        "measure":         PriorConfig(1.5, "Read an angle from a protractor"),
        "make_angle":      PriorConfig(1.6, "Open build: make an angle of a named kind (acute/right/obtuse/straight) or within a degree range"),
        "classify_pairs":  PriorConfig(2.5, "Identify complementary/supplementary/vertical/adjacent pairs"),
        "solve_unknown":   PriorConfig(3.5, "Solve for an unknown angle from a relationship"),
        "solve_algebraic": PriorConfig(4.5, "Set up and solve a linear equation for an unknown angle"),
        "transversal":     PriorConfig(5.5, "Parallel-lines transversal and triangle angle-sum problems"),
    },
    "transformation-lab": {
        "apply_translation_reflection": PriorConfig(2.5, "Produce the image of a translation or reflection on the coordinate plane"),
        "apply_rotation":               PriorConfig(3.5, "Rotate a figure 90/180/270 degrees about the origin"),
        "identify_transformation":      PriorConfig(4.0, "Name the single transformation and its parameters from a pre-image and image"),
        "compose_sequence":             PriorConfig(5.0, "Reach a target image with a sequence of two or more transformations"),
        "dilation_similarity":          PriorConfig(5.5, "Apply a scale factor about the origin; reason about similarity vs congruence"),
    },
    "comparison-builder": {
        "compare_groups":    PriorConfig(1.5, "Concrete: visual group comparison"),
        "one_more_less":     PriorConfig(2.5, "Pictorial: adjacent number reasoning"),
        "compare_numbers":   PriorConfig(3.5, "Pictorial: symbolic comparison (>, <, =)"),
        "order":             PriorConfig(4.5, "Transitional: order multiple values"),
    },
    "place-value-chart": {
        "identify":      PriorConfig(1.5, "Concrete: identify place name and digit value"),
        "build":         PriorConfig(2.5, "Pictorial: construct number in chart"),
        "compare":       PriorConfig(3.5, "Pictorial: challenging multi-digit numbers"),
        "expanded_form": PriorConfig(4.5, "Transitional: expanded form with larger numbers"),
    },
    "skip-counting-runner": {
        "count_along":              PriorConfig(1.5, "Concrete: follow skip-count sequence"),
        "predict":                  PriorConfig(2.5, "Pictorial: anticipate next value"),
        "fill_missing":             PriorConfig(3.5, "Pictorial: complete missing terms"),
        "find_skip_value":          PriorConfig(4.5, "Transitional: discover skip interval"),
        "connect_multiplication":   PriorConfig(5.5, "Symbolic: link to multiplication facts"),
    },
    "number-sequencer": {
        "count_from":    PriorConfig(1.5, "Concrete: continue counting from value"),
        "before_after":  PriorConfig(2.5, "Pictorial: identify adjacent numbers"),
        "spot_error":    PriorConfig(3.5, "Pictorial: identify one wrong sequence value"),
        "order_cards":   PriorConfig(3.5, "Pictorial: sequence a set of numbers"),
        "fill_missing":  PriorConfig(4.5, "Transitional: complete pattern gaps"),
        "decade_fill":   PriorConfig(5.5, "Symbolic: cross decade boundaries"),
    },
    "number-bond": {
        "decompose":       PriorConfig(1.5, "Concrete: break whole into parts"),
        "ten_and_ones":    PriorConfig(2.0, "Concrete: split a teen number into a full ten and the ones (K.NBT.1)"),
        "missing_part":    PriorConfig(2.5, "Pictorial: find unknown part"),
        "fact_family":     PriorConfig(3.5, "Pictorial: generate related facts"),
        "build_equation":  PriorConfig(4.5, "Transitional: write symbolic equation"),
    },
    "number-tracer": {
        "trace":     PriorConfig(1.0, "Concrete: follow dotted numeral path"),
        "copy":      PriorConfig(2.0, "Pictorial: write digit with model visible"),
        "write":     PriorConfig(3.0, "Pictorial: write digit from prompt only"),
        "sequence":  PriorConfig(4.0, "Transitional: write missing number in sequence"),
    },
    "addition-subtraction-scene": {
        "act_out":          PriorConfig(1.5, "Concrete: manipulate objects in scene"),
        "build_equation":   PriorConfig(2.5, "Pictorial: represent scene as equation"),
        "solve_story":      PriorConfig(3.5, "Pictorial: solve a word problem"),
        "create_story":     PriorConfig(4.5, "Transitional: write story for equation"),
    },
    "multiplication-explorer": {
        "build":           PriorConfig(1.5, "Concrete: construct groups/arrays"),
        "connect":         PriorConfig(2.5, "Pictorial: link representations"),
        "commutative":     PriorConfig(3.5, "Pictorial: apply commutative property"),
        "distributive":    PriorConfig(4.5, "Transitional: break apart with distribution"),
        "missing_factor":  PriorConfig(5.5, "Symbolic: solve for unknown factor"),
        "fluency":         PriorConfig(6.5, "Symbolic: rapid fact recall"),
    },
    "sorting-station": {
        "sort_one":         PriorConfig(1.5, "Concrete: sort by single visible attribute"),
        "sort_attribute":   PriorConfig(2.5, "Pictorial: sort by named property"),
        "sort_variety":     PriorConfig(3.0, "Pictorial: re-sort the same set by a different rule (flexible classification)"),
        "count_compare":    PriorConfig(3.5, "Pictorial: count and compare sorted groups"),
        "say_rule":         PriorConfig(3.5, "Pictorial: say the rule of a finished sort, or find the card in the wrong group"),
        "odd_one_out":      PriorConfig(4.0, "Pictorial: identify the exception"),
        "two_attributes":   PriorConfig(5.0, "Transitional: multi-criterion classification"),
        "tally_record":     PriorConfig(5.5, "Transitional: sort and record tally counts"),
    },
    "shape-sorter": {
        "identify":  PriorConfig(1.5, "Concrete: name 2D shapes by recognition"),
        "find_real_object": PriorConfig(3.0, "Pictorial: say the 2D shape in a familiar object's outline"),
        "count":     PriorConfig(2.5, "Pictorial: count sides and corners"),
        "sort":      PriorConfig(3.5, "Pictorial: classify by geometric property"),
    },
    "shape-builder": {
        "build":              PriorConfig(1.5, "Concrete: construct given shape"),
        "make_shape":         PriorConfig(1.6, "Concrete: open build, any shape with the asked properties"),
        "measure":            PriorConfig(2.5, "Pictorial: find side lengths/angles"),
        "classify_by_lines":  PriorConfig(3.0, "Pictorial: classify by parallel/perpendicular lines (CCSS 4.G.1-2)"),
        "classify":           PriorConfig(3.5, "Pictorial: identify shape properties"),
        "compose":            PriorConfig(4.5, "Transitional: combine shapes"),
        "find_symmetry":      PriorConfig(5.5, "Symbolic: analyze symmetry lines"),
        "coordinate_shape":   PriorConfig(6.5, "Symbolic: build shapes on coordinate plane"),
    },
    "shape-tracer": {
        "trace":                    PriorConfig(1.5, "Concrete: follow dotted shape outline"),
        "connect_dots":             PriorConfig(2.5, "Pictorial: guided vertex construction"),
        "complete":                 PriorConfig(3.5, "Pictorial: finish partial shape"),
        "draw_from_description":    PriorConfig(4.5, "Transitional: construct from verbal cues"),
    },
    "math-fact-fluency": {
        "visual_fact":     PriorConfig(1.5, "Concrete: picture-based fact recognition"),
        "match":           PriorConfig(2.5, "Pictorial: connect visual to equation"),
        "equation_solve":  PriorConfig(3.5, "Pictorial: solve bare equation (MC)"),
        "missing_number":  PriorConfig(4.5, "Transitional: find unknown operand"),
        "speed_round":     PriorConfig(5.5, "Symbolic: timed rapid recall"),
    },
    "addition-fact-strategies": {
        "plus_zero":  PriorConfig(3.0, "Symbolic recall: n + 0 keeps the number (help on miss)"),
        "plus_one":   PriorConfig(3.5, "Symbolic recall: n + 1 is the next number"),
        "doubles":    PriorConfig(4.0, "Symbolic recall: doubles 1+1 to 9+9"),
        "turnaround": PriorConfig(4.5, "Strategy: commutativity, known flipped fact on miss"),
        "plus_two":   PriorConfig(5.0, "Symbolic recall: count on two"),
        "big_facts":  PriorConfig(5.5, "Symbolic recall: remaining facts, addends 3-9"),
    },
    "picture-card": {
        "find_thing": PriorConfig(0.5, "Pictorial: tap the named thing out of two or three drawings"),
        "find_part": PriorConfig(1.0, "Pictorial: tap the named part of a drawing"),
        "part_job": PriorConfig(1.8, "Pictorial: tap the part that does a job"),
        "name_part": PriorConfig(2.2, "Spoken: say the name of a lit part"),
    },
    "dot-cards": {
        "quick_total": PriorConfig(3.0, "Pictorial: conceptual subitizing, two colored groups composed at a glance"),
    },
    "3d-shape-explorer": {
        "identify_3d":      PriorConfig(1.5, "Concrete: name 3D shapes from visual display"),
        "match_real_world":  PriorConfig(2.5, "Pictorial: connect shapes to real-world objects"),
        "2d_vs_3d":         PriorConfig(3.5, "Pictorial: compare and sort 2D vs 3D shapes"),
        "faces_properties":  PriorConfig(4.5, "Transitional: analyze faces/edges/vertices"),
        "shape_riddle":     PriorConfig(5.5, "Symbolic: deductive identification from clues"),
    },
    "strategy-picker": {
        "guided":       PriorConfig(1.5, "Concrete: follow a given strategy with scaffolding"),
        "match":        PriorConfig(2.5, "Pictorial: identify strategy from worked solution"),
        "try_another":  PriorConfig(3.5, "Pictorial: solve same problem a different way"),
        "compare":      PriorConfig(4.5, "Transitional: reflect on multiple strategies"),
        "choose":       PriorConfig(5.5, "Symbolic: autonomous strategy selection"),
    },
    "ratio-table": {
        "build_ratio":      PriorConfig(2.5, "Pictorial: construct equivalent ratio with slider"),
        "missing_value":    PriorConfig(3.5, "Pictorial: find hidden value in scaled ratio"),
        "find_multiplier":  PriorConfig(4.5, "Transitional: discover scale factor between ratios"),
        "unit_rate":        PriorConfig(5.5, "Symbolic: calculate and apply unit rate"),
    },
    "matrix-display": {
        "transpose":           PriorConfig(2.5, "Pictorial: swap rows and columns"),
        "add_subtract":        PriorConfig(3.5, "Pictorial: element-wise add/subtract"),
        "multiply":            PriorConfig(4.5, "Transitional: row-by-column multiplication"),
        "determinant_inverse": PriorConfig(5.5, "Symbolic: determinant and inverse"),
    },
    "two-way-table": {
        "joint_probability":       PriorConfig(4.0, "Transitional: P(A and B) from joint cell / grand total"),
        "marginal_distribution":   PriorConfig(4.5, "Transitional: P(A) from row/column sum / grand total, totals hidden"),
        "conditional_probability": PriorConfig(5.0, "Symbolic: P(A|B) from joint / conditioning marginal, totals hidden"),
        "independence_test":       PriorConfig(5.5, "Symbolic: expected joint P(A)·P(B) vs observed P(A∩B)"),
    },
    "double-number-line": {
        "equivalent_ratios": PriorConfig(2.5, "Pictorial: scale given unit rate to find pairs"),
        "find_missing":      PriorConfig(3.5, "Pictorial: find missing values in ratio"),
        "unit_rate":         PriorConfig(4.5, "Transitional: discover unit rate via division"),
    },
    "tape-diagram": {
        "represent":         PriorConfig(1.5, "Concrete: build diagram from word problem"),
        "solve_part_whole":  PriorConfig(2.5, "Pictorial: standard part-whole problems"),
        "solve_comparison":  PriorConfig(3.5, "Pictorial: comparison problems"),
        "multi_step":        PriorConfig(4.5, "Transitional: multi-step word problems"),
    },
    "factor-tree": {
        "guided_small":      PriorConfig(1.5, "Concrete: small composites (4-24) with factor pair hints"),
        "guided_medium":     PriorConfig(2.5, "Pictorial: medium composites (24-60) with hints"),
        "unguided":          PriorConfig(3.5, "Pictorial: medium composites (20-60) without hints"),
        "unguided_large":    PriorConfig(4.5, "Transitional: larger composites (40-80) without hints"),
        "assessment_intro":  PriorConfig(5.5, "Transitional: medium-large composites (40-80), no hints, no reset"),
        "assessment":        PriorConfig(6.5, "Symbolic: large composites (40-100), no hints, no reset"),
    },
    "bar-model": {
        "say_what_it_shows": PriorConfig(2.0, "Pictorial: explain a true graph comparison aloud (K)"),
        "compare_two_graphs": PriorConfig(2.2, "Pictorial: compare related one-to-one surveys aloud (K)"),
        "predict_then_collect": PriorConfig(2.1, "Pictorial: guess the most popular, record answers as they come in, check the guess (MEAS001-03-F)"),
        "read_one_to_one":    PriorConfig(1.2, "Concrete: count a one-icon-per-object row (K.MD.B.3)"),
        "most_least":         PriorConfig(1.4, "Concrete: which one-to-one row has the most / fewest (K.MD.B.3)"),
        "compare_bars":       PriorConfig(1.5, "Concrete: which bar is taller (K-1, K.MD.A.2)"),
        "match_to_bar":       PriorConfig(1.6, "Concrete: match a group of objects to the row showing that many (K.MD.B.3)"),
        "build_one_to_one":   PriorConfig(1.8, "Concrete: record a mixed pile onto a sticker chart, one per object (K.MD.B.3)"),
        "read_scale":         PriorConfig(2.5, "Pictorial: read value of named bar from scaled axis (2.MD.D.10)"),
        "picture_graph":      PriorConfig(3.0, "Pictorial: icon-based graph, 1 icon = N items (2.MD.D.10, 3.MD.B.3)"),
        "scaled_bar_graph":   PriorConfig(3.5, "Strategy: read step-2/5/10 bar graph including mid-bar values (3.MD.B.3)"),
        "graph_word_problem": PriorConfig(4.5, "Transitional: 'how many more' / totals from a graph"),
        "build_graph":        PriorConfig(5.5, "Transitional: construct graph from dataset, choose own scale (3.MD.B.3)"),
        "make_graph":         PriorConfig(1.9, "Open build: fill an empty picture graph so the data fits an ask (most, fewest, same, N more) (K.MD.B.3, 1.MD.C.4)"),
    },
    "hundreds-chart": {
        "highlight_sequence": PriorConfig(1.5, "Highlight all cells in a skip-count pattern"),
        "complete_sequence":  PriorConfig(2.5, "Complete a partially highlighted skip-count sequence"),
        "identify_pattern":   PriorConfig(3.5, "Describe the visual pattern formed on the grid"),
        "find_skip_value":    PriorConfig(4.5, "Determine the skip interval from highlighted cells"),
    },
    "ordinal-line": {
        "identify":           PriorConfig(1.5, "Concrete: name ordinal position"),
        "match":              PriorConfig(2.5, "Pictorial: connect ordinal to symbol"),
        "relative_position":  PriorConfig(3.5, "Pictorial: before/after reasoning"),
        "sequence_story":     PriorConfig(4.5, "Transitional: ordinals in story context"),
        "build_sequence":     PriorConfig(5.5, "Symbolic: construct ordering from scratch"),
    },
    "coin-counter": {
        "identify":    PriorConfig(1.0, "Name coins by appearance"),
        "count-like":  PriorConfig(1.5, "Count sets of same coin type"),
        "count-mixed": PriorConfig(2.5, "Count mixed coin sets"),
        "compare":     PriorConfig(3.0, "Compare two coin groups"),
        "make-amount": PriorConfig(3.5, "Build a target amount with coins"),
        "show-amount": PriorConfig(3.6, "Open build: make a stated amount any way on an empty tray"),
        "make-change": PriorConfig(4.5, "Calculate change from a purchase"),
        "fewest-coins": PriorConfig(5.0, "Make amount using minimum coins"),
    },
    "time-sequencer": {
        "sequence-3":        PriorConfig(1.0, "Order 3 daily events"),
        "time-of-day":       PriorConfig(1.5, "Match events to morning/afternoon/night"),
        "sequence-5":        PriorConfig(2.0, "Order 5 daily events"),
        "missing-middle":    PriorConfig(2.0, "Pick the missing middle step of a 3-step routine"),
        "before-after":      PriorConfig(2.5, "What happens before/after X?"),
        "duration-compare":  PriorConfig(3.0, "Which takes longer?"),
        "duration-order":    PriorConfig(3.5, "Order 3 activities from shortest to longest duration"),
        "read-schedule":     PriorConfig(4.0, "Read a simple daily schedule with clock times"),
    },
    "analog-clock": {
        "hand_name":  PriorConfig(0.8, "K: point at the hour hand or the minute hand"),
        "count_face": PriorConfig(1.0, "K: tap 1-12 in order around the clock face"),
        "hear_time":  PriorConfig(1.3, "K: hear a whole-hour time and pick the face that shows it"),
        "read":      PriorConfig(1.5, "Read analog clock face and pick correct time"),
        "set_time":  PriorConfig(2.5, "Drag clock hands to show a given time"),
        "match":     PriorConfig(3.5, "Match analog face to digital display"),
        "elapsed":   PriorConfig(4.5, "Determine elapsed time using stopwatch"),
    },
    "spatial-scene": {
        "identify":          PriorConfig(1.0, "Identify position word from multiple choice"),
        "place_in":          PriorConfig(1.5, "Containment: put an object inside a container"),
        "place":             PriorConfig(2.0, "Place object at described position on grid"),
        "describe":          PriorConfig(3.0, "Select position word for shown arrangement"),
        "place_between":     PriorConfig(3.5, "Place an object between two reference objects"),
        "follow_directions": PriorConfig(4.0, "Multi-step spatial placement"),
        "describe_scene":    PriorConfig(4.5, "Describe a fixed-perspective spatial relation aloud"),
    },
    # Design prior, not empirically calibrated.
    "spatial-path": {
        "choose_route": PriorConfig(2.5, "Pictorial: choose the route whose shape goes over/under/through/around/across a landmark"),
        # Sessions generated before the eval mode was registered.
        "default":      PriorConfig(2.5, "Choose a route by its movement relation"),
    },
    "shape-composer": {
        "compose-match":   PriorConfig(-0.5, "Compose shapes to match a target silhouette"),
        "free-create":     PriorConfig(-0.3, "Open build: compose your own picture from a recipe of shapes, all touching"),
        "compose-picture": PriorConfig(0.0, "Arrange shapes to compose a target picture"),
        "decompose":       PriorConfig(0.5, "Identify component shapes of a composite"),
        "how-many-ways":   PriorConfig(1.0, "Determine minimum pieces needed for composition"),
    },
    "net-folder": {
        "count_faces_edges_vertices": PriorConfig(-0.8, "Count faces, edges, and vertices of a 3D solid"),
        "identify_solid":             PriorConfig(-0.3, "Identify the 3D solid from its appearance or net"),
        "match_faces":                PriorConfig(0.2, "Match highlighted net faces to corresponding solid faces"),
        "valid_net":                  PriorConfig(0.7, "Determine whether a given 2D net folds into a valid solid"),
        "surface_area":               PriorConfig(1.2, "Calculate surface area by summing face areas from the net"),
    },
    "equation-builder": {
        "build-simple":       PriorConfig(1.0, "Build a given equation from tiles"),
        "make-n":             PriorConfig(1.1, "Open build: make any number sentence that equals a stated total"),
        "missing-result":     PriorConfig(1.5, "Find the result of an equation"),
        "true-false":         PriorConfig(2.0, "Determine if an equation is true or false"),
        "missing-operand":    PriorConfig(2.5, "Find a missing operand in an equation"),
        "balance-both-sides": PriorConfig(3.5, "Make both sides of = equal"),
        "rewrite":            PriorConfig(4.0, "Express an equation in a different form"),
    },
    "parameter-explorer": {
        "explore":                PriorConfig(1.0, "Free exploration with guided observations"),
        "predict-direction":      PriorConfig(2.0, "Predict output direction when parameter changes"),
        "identify-relationship":  PriorConfig(3.0, "Identify which parameter has strongest effect"),
        "predict-value":          PriorConfig(3.5, "Quantitative prediction of output value"),
    },
    "formula-lab": {
        "free-explore":       PriorConfig(1.5, "Observe a formula output while directly varying one input"),
        "predict-direction":  PriorConfig(2.5, "Predict the direction of output change before testing"),
        "predict-magnitude":  PriorConfig(3.5, "Predict signed relative output change before testing"),
        "construct-formula":  PriorConfig(5.0, "Assemble the symbolic relationship from its tokens"),
        "transfer-apply":     PriorConfig(8.0, "Apply the formula in a new context with the output withheld"),
    },
    "equation-workspace": {
        "guided-solve":        PriorConfig(1.5, "Operations highlighted as hints, student clicks in order"),
        "identify-operation":  PriorConfig(2.5, "Given partially-solved equation, identify the next valid step (MC)"),
        "solve":               PriorConfig(3.0, "Student picks operations freely, single-path validation"),
        "multi-step":          PriorConfig(4.0, "Longer equations requiring 4+ steps to solve"),
    },
    # -----------------------------------------------------------------
    # Assessment primitives
    # -----------------------------------------------------------------
    "knowledge-check": {
        "recall":   PriorConfig(1.5, "Bloom's recall: fact retrieval, obvious distractors"),
        "apply":    PriorConfig(3.0, "Bloom's apply: use knowledge to solve problems"),
        "analyze":  PriorConfig(4.5, "Bloom's analyze: multi-step reasoning, plausible distractors"),
        "evaluate": PriorConfig(6.0, "Bloom's evaluate: expert reasoning, strong distractors"),
    },
    "fill-in-blanks":             {"default": PriorConfig(3.5, "Fill in missing values")},
    "matching-activity":          {"default": PriorConfig(2.5, "Match pairs")},
    "sequencing-activity":        {"default": PriorConfig(3.0, "Order items correctly")},
    "true-false":                 {"default": PriorConfig(2.0, "True/false questions")},
    "categorization-activity":    {"default": PriorConfig(3.0, "Categorize items")},
    # -----------------------------------------------------------------
    # Literacy primitives
    # -----------------------------------------------------------------
    "sound-swap": {
        "addition":     PriorConfig(2.0, "Addition: add a phoneme to make a new word"),
        "deletion":     PriorConfig(3.0, "Deletion: remove a phoneme to reveal a new word"),
        "substitution": PriorConfig(4.0, "Substitution: swap a phoneme to change the word"),
        "swap_build":   PriorConfig(4.1, "Open build: change any one letter of a CVC word to make any real word"),
    },
    "phonics-blender": {
        "cvc":          PriorConfig(1.5, "CVC: simple 3-phoneme blending"),
        "cvce_blend":   PriorConfig(2.5, "CVCE/blends: silent-e and consonant blends"),
        "digraph":      PriorConfig(3.5, "Digraphs: two letters, one sound (sh, ch, th)"),
        "advanced":     PriorConfig(5.0, "Advanced: r-controlled vowels and diphthongs"),
        "build_blend":  PriorConfig(2.6, "Open build: join start and ending tiles into any real word with a blend"),
    },
    "word-flip": {
        "plural_s":   PriorConfig(1.5, "Spoken production: regular plurals formed by adding -s"),
        "plural_es":  PriorConfig(3.0, "Spoken production: regular plurals formed by adding -es after s/x/ch/sh"),
        "past_ed":    PriorConfig(3.5, "Spoken production: regular past forms made by adding -ed"),
        "build_inflect": PriorConfig(3.6, "Open build: make any plural or past word from base and ending cards (s, es, ies, ed)"),
        "plural_y":   PriorConfig(4.0, "Spoken production: consonant-y plurals formed by changing y to -ies"),
        "irregulars": PriorConfig(5.0, "Spoken production: recall common irregular plural forms"),
        "past_irregular": PriorConfig(5.5, "Spoken production: recall common irregular past forms"),
    },
    "rhyme-studio": {
        "recognition":    PriorConfig(1.5, "Recognition: SAY yes or no — do these words rhyme?"),
        "identification": PriorConfig(2.5, "Guided: SAY the rhyming word from 2-3 spoken choices"),
        "pair_build":     PriorConfig(2.6, "Open build: tap two of eight pictures that rhyme; same-start decoys"),
        "production":     PriorConfig(5.0, "Open production: SAY any real word that rhymes with the target"),
        "collection":     PriorConfig(6.5, "Open family construction: retain three distinct valid rhymes"),
    },
    # DI port 2026-08-12 — the STRUCTURE changed, so the betas moved with it.
    # Every mode went from an ungraded button press (record, then self-rate 1-5)
    # to unaided spoken production judged word by word by the live tutor.
    # `accuracy` is pinned to di-sentence-reading's `read_sentence` (3.0): the
    # same act, on the same benched 3-8 word utterance window. The other two
    # keep their spacing above it.
    "read-aloud-studio": {
        "accuracy":   PriorConfig(3.0, "Production: decode a printed line COLD and read it aloud, every word in order"),
        "expression": PriorConfig(4.5, "Production: read back a modelled phrase — phrasing taught, words judged"),
        "dialogue":   PriorConfig(5.5, "Production: read back a modelled character line — voice taught, words judged"),
        # From reading-repair-studio (2026-12-26, principle 6): a cold read the child checks against the print and
        # repairs; the tutor judges every read and never names the wrong word.
        "repair":     PriorConfig(4.0, "Production: read a printed line COLD, check it against the print, reread to fix a slip"),
    },
    "context-clues-detective": {
        "definition":      PriorConfig(1.5, "Definition: meaning stated directly in text"),
        "synonym_antonym":  PriorConfig(2.5, "Synonym/Antonym: meaning from similar/opposite words"),
        "example":         PriorConfig(3.5, "Example: meaning from given examples"),
        "inference":       PriorConfig(5.5, "Inference: meaning from broader context"),
    },
    "sentence-analyzer": {
        "identify_pos":     PriorConfig(1.5, "Identify part of speech from multiple choice"),
        "identify_role":    PriorConfig(3.0, "Identify grammatical role from multiple choice"),
        "label_all":        PriorConfig(5.0, "Label all words with parts of speech"),
        "parse_structure":  PriorConfig(6.5, "Parse subject/predicate groups and classify sentence type"),
    },
    "sentence-builder": {
        "build_sentence":   PriorConfig(1.6, "Open build: make any question or telling sentence about a named thing from word tiles"),
        "simple":           PriorConfig(1.5, "Simple: subject-verb-object sentence"),
        "compound":         PriorConfig(3.0, "Compound: two clauses with conjunction"),
        "complex":          PriorConfig(5.0, "Complex: subordinate clause construction"),
        "compound_complex": PriorConfig(7.0, "Compound-complex: multi-clause sentence"),
    },
    "figurative-language-finder": {
        "build_figurative": PriorConfig(3.5, "Open build: write your own simile, metaphor, personification, hyperbole or alliteration"),
        "sound_devices": PriorConfig(2.0, "Sound devices: alliteration, onomatopoeia"),
        "comparison":    PriorConfig(3.0, "Comparison: simile and metaphor"),
        "advanced":      PriorConfig(4.5, "Advanced: personification, hyperbole, imagery"),
        "idiom":         PriorConfig(6.0, "Idiom: culturally specific expressions"),
    },
    "spelling-pattern-explorer": {
        "short_vowel":   PriorConfig(1.5, "Short vowel: CVC patterns"),
        "long_vowel":    PriorConfig(2.5, "Long vowel: CVCe, vowel teams"),
        "r_controlled":  PriorConfig(3.5, "R-controlled: ar, er, ir, or, ur"),
        "silent_letter": PriorConfig(4.0, "Silent letter: kn, wr, gn, mb"),
        "morphological": PriorConfig(5.0, "Morphological: suffix changes, Latin roots"),
        "pattern_build": PriorConfig(2.6, "Open build: make any real word with a named spelling pattern (ai, a_e, ar, kn)"),
    },
    "story-map": {
        "bme":            PriorConfig(1.5, "BME: beginning-middle-end (K-1)"),
        "story_mountain": PriorConfig(3.0, "Story mountain: 5-part arc (2-3)"),
        "plot_diagram":   PriorConfig(5.0, "Plot diagram: Freytag's pyramid (4-6)"),
        "heros_journey":  PriorConfig(6.5, "Hero's journey: complex structure (5-6)"),
    },
    "poetry-lab": {
        "rhyme_hunt":  PriorConfig(1.5, "Rhyme hunt: hear poem and identify rhyming pair (K-1)"),
        "analysis":    PriorConfig(3.5, "Analysis: identify poetic elements"),
        "composition": PriorConfig(6.0, "Composition: compose poem from template"),
    },
    "text-structure-analyzer": {
        "chronological_description": PriorConfig(2.0, "Chronological/description structure"),
        "cause_effect":              PriorConfig(2.5, "Cause-effect relationships"),
        "compare_contrast":          PriorConfig(3.0, "Compare-contrast analysis"),
        "problem_solution":          PriorConfig(3.5, "Problem-solution identification"),
    },
    "paragraph-architect": {
        "build_paragraph": PriorConfig(2.6, "Open build: order sentence cards into a paragraph; leave out facts about another topic"),
        "informational": PriorConfig(2.5, "Informational paragraph construction"),
        "narrative":     PriorConfig(3.5, "Narrative paragraph with elements"),
        "opinion":       PriorConfig(5.0, "Opinion paragraph with claim + support"),
    },
    "opinion-builder": {
        "build_opinion": PriorConfig(3.1, "Open build: order cards into an OREO answer for either side"),
        "oreo": PriorConfig(3.0, "OREO: Opinion-Reason-Example-Opinion (2-4)"),
        "cer":  PriorConfig(5.5, "CER: Claim-Evidence-Reasoning (5-6)"),
    },
    "revision-workshop": {
        "add_details":       PriorConfig(2.0, "Add sensory/specific details"),
        "word_choice":       PriorConfig(3.0, "Replace weak/vague words"),
        "combine_sentences": PriorConfig(3.5, "Combine choppy sentences"),
        "transitions":       PriorConfig(4.5, "Add/improve transition words"),
        "reorganize":        PriorConfig(5.5, "Reorder for logical flow"),
        "concision":         PriorConfig(6.5, "Eliminate wordiness"),
    },
    # L1 ladder (2026-09-11). The modes were WORD LENGTHS until this slice, which
    # made one act look like three skills; they are now the three acts of
    # syllable awareness, and word length moved to the support tier. The betas
    # are unchanged in magnitude, so no ability estimate shifts by more than the
    # re-labelling implies. The three legacy keys are KEPT so historical attempts
    # filed under a length band still resolve to the counting act they were.
    "syllable-clapper": {
        "blend_syllables": PriorConfig(1.5, "Blending: hear the parts, say the whole word"),
        "count_parts":     PriorConfig(2.5, "Segmenting: hear the word, clap and say how many parts"),
        "delete_compound": PriorConfig(3.5, "Compound deletion: say a two-word compound without one of its words"),
        "build_parts":     PriorConfig(2.6, "Open build: make any real word with a stated number of parts from syllable cards"),
        # Retired 2026-09-11 — word-length bands, read-only for old attempts.
        "easy":   PriorConfig(2.0, "RETIRED band: counting, 1-2 syllable words"),
        "medium": PriorConfig(2.5, "RETIRED band: counting, 2-3 syllable words"),
        "hard":   PriorConfig(3.0, "RETIRED band: counting, 3-4 syllable words"),
    },
    "letter-spotter": {
        "name_it":   PriorConfig(1.5, "Recognition: name the letter shown"),
        "find_it":   PriorConfig(2.5, "Guided: find target letter in grid"),
        "match_it":  PriorConfig(3.5, "Application: match uppercase to lowercase"),
    },
    "letter-sound-link": {
        "see_hear":       PriorConfig(1.5, "Recognition: see letter, pick its sound"),
        "hear_see":       PriorConfig(2.5, "Guided: hear sound, identify the letter"),
        "keyword_match":  PriorConfig(3.5, "Application: match letter to keyword"),
    },
    # Direct Instruction (live-judged spoken production). Continuant response
    # class throughout; modes differ by task identity, not by sound difficulty.
    "di-letter-sounds": {
        "letter_sound":         PriorConfig(1.5, "Isolated: see letter, produce its continuous sound"),
        "letter_sound_review":  PriorConfig(2.5, "Review: re-produce taught sounds from a mixed cumulative set"),
        "first_sound_in_word":  PriorConfig(3.5, "Onset isolation: say the first sound of a spoken word"),
    },
    # L1 ladder (2026-08-04). Same spoken single-word response class throughout;
    # modes differ by code-owned word pool, not by surface interaction.
    "di-word-reading": {
        "cvc_reading":         PriorConfig(2.0, "Decoding: blend and read one short-vowel CVC word aloud"),
        "read_word":           PriorConfig(2.5, "Production: read one printed CVC or sight word aloud"),
        "sight_word":          PriorConfig(3.0, "Recall: read one irregular high-frequency word aloud as a whole"),
        "word_reading_review": PriorConfig(3.5, "Review: read taught CVC and sight words from a wide cumulative mix"),
    },
    # L1 ladder (2026-07-24, +name_numeral 2026-09-05). Every mode answers with
    # a spoken NUMBER WORD — one benched response class, five skills. Deferred:
    # multiplication (G3, needs its own curriculum fit + grade gate);
    # missing-addend (L4). name_numeral ties counting_next at the floor: both
    # are entry tasks and nothing in the evidence orders them yet.
    "di-math-facts": {
        "name_numeral":     PriorConfig(1.5, "Production: name a printed numeral aloud with the number word"),
        "counting_next":    PriorConfig(1.5, "Sequence: see a number, say the number that comes next"),
        "answer_fact":      PriorConfig(2.0, "Production: answer a printed addition fact aloud with the number word"),
        "fact_review":      PriorConfig(2.5, "Review: answer taught facts from a wide cumulative mix"),
        "subtraction_fact": PriorConfig(3.0, "Production: answer a printed subtraction fact aloud with the number word"),
    },
    # L1 ladder (2026-09-03). All tasks use the same dice stage and a benched
    # short spoken response. The load rises from naming one visible quantity,
    # through relational comparison, to composing two quantities mentally.
    "di-dice-roll": {
        "count_pips":    PriorConfig(1.5, "Perceptual: say one die's visible pip quantity"),
        "compare_dice":  PriorConfig(2.5, "Relational: compare two visible pip quantities and say left, right, or same"),
        "sum_two_dice":  PriorConfig(3.5, "Composition: combine two visible pip quantities and say the total"),
    },
    # L1 ladder (2026-08-07). Four identities on ONE drawn-shape stage, across
    # two ALREADY-BENCHED response classes: naming is the single-spoken-word
    # class, and a count is a number word in 3..6 (the #46 class; the menu tops
    # out at a hexagon, so no multi-word numeral arises and item 10's compound
    # gate does not apply). Ordering: one recall (name) < the same act over a
    # wide cumulative draw (review) < a new attribute act (sides) < the same act
    # on point-percepts, which are easier to skip or double-count (corners).
    # Counting items are POLYGON-ONLY — a curved shape has no defensible side
    # count for a young child (0 straight sides vs 1 curved edge).
    "di-shapes": {
        "name_shape":    PriorConfig(1.5, "Production: name a drawn 2D shape aloud, at any rotation"),
        "shape_review":  PriorConfig(2.5, "Review: name shapes drawn from a wide cumulative mix rather than one focused set"),
        "build_shape":   PriorConfig(2.8, "Open build: make the named flat shape on a dot grid; any shape with its defining properties passes"),
        "find_real_object": PriorConfig(3.0, "Pictorial production: say the 2D shape in a familiar object's outline"),
        "count_sides":   PriorConfig(3.0, "Attribute: say how many sides a drawn 2D shape has, as a number word"),
        "count_corners": PriorConfig(3.5, "Attribute: say how many corners (vertices) a drawn 2D shape has, as a number word"),
    },
    # L1 ladder (2026-07-25). Connected text — every mode is the SAME response
    # class (a printed 3-8 word sentence read aloud), the class benched in the
    # standing-gate sitting, so the ladder needed no new sitting. A mode changes
    # which POOL is drawn, i.e. which reading skill the item exercises.
    # read_sentence keeps its L0 β of 3.0, one rung above read_word (2.5).
    # Deferred: a longer-text rung (leaves the benched scope) and pace/expression
    # (read-aloud-studio's territory; L0 judging refuses to judge speed).
    "di-sentence-reading": {
        "decodable_sentence":    PriorConfig(2.5, "Production: read a fully sound-it-out CVC sentence aloud — blending in connected text"),
        "read_sentence":         PriorConfig(3.0, "Production: read one printed short sentence aloud, every word in order"),
        "sentence_review":       PriorConfig(3.5, "Review: re-read taught sentences drawn from a wide cumulative mix"),
        "sight_phrase_sentence": PriorConfig(4.0, "Production: read a sentence dense in irregular high-frequency words — whole-word recall in connected text"),
    },
    # The content-generic DI pack. Its modes name the ACT, not a subject — one
    # instance can serve any skill whose answer is a short spoken word — so the
    # betas rank the act's own load (enumerate < decode < recall), and the skill
    # difficulty rides on the objective this instance was generated for.
    "di-spoken-practice": {
        "count_and_say":  PriorConfig(1.5, "Enumerate: count a group of pictures and say how many"),
        # 2026-09-06: the closed-set comparative shape (lesson-bench item 30c).
        # The menu is read aloud on every ask, so it sits between enumerating
        # and unaided recall — production, but over words the child just heard.
        "compare_choice": PriorConfig(2.0, "Closed set: say which named word describes a shown pair"),
        "read_aloud":     PriorConfig(2.5, "Decode: read the printed stimulus aloud"),
        "say_answer":     PriorConfig(3.0, "Recall: produce a spoken answer the child was not shown"),
        # 2026-09-07: the first open-proposition shape (qa/di item 36). The child
        # states an IDEA in any words and is judged on meaning — unaided
        # production of a proposition, the hardest act in the pack.
        "explain_concept": PriorConfig(4.0, "Open proposition: state in own words what a shown instance means or the rule it follows"),
        # 2026-11-10: K grammar frames (handoff H1). A picture + a heard sentence with one gap; code builds the key.
        "article_choice": PriorConfig(2.0, "Grammar frame: say a, an or the for the gap in a heard sentence"),
        "pronoun_choice": PriorConfig(2.5, "Grammar frame: say the pronoun for a pictured person or group"),
        "verb_form":      PriorConfig(2.5, "Grammar frame: say the present verb form that agrees with the subject"),
        "verb_tense":     PriorConfig(3.0, "Grammar frame: say the verb form for yesterday, every day or tomorrow"),
        "joining_word":   PriorConfig(2.5, "Grammar frame: say and or but to join two heard ideas"),
        "how_word":       PriorConfig(2.5, "Grammar frame: say quickly, slowly, loudly or quietly for a pictured action"),
        "who_did":        PriorConfig(2.5, "Grammar frame: say who did the action, or what they did, in a heard sentence"),
        "whole_sentence": PriorConfig(2.5, "Grammar frame: say whether heard words make a whole sentence"),
    },
    # The first "DI for Older Learners" pack (design brief 2026-09-07): a
    # multi-digit subtraction said one column at a time, each STEP judged where
    # it happens. Both modes are the same act (read a column, say the move and
    # the difference); the regroup mode adds the decision that carries the
    # skill's signature errors (smaller-from-larger, forgot-to-decrement).
    "di-worked-procedure": {
        "subtract_no_regroup": PriorConfig(2.0, "Procedure: talk through a multi-digit subtraction with no regrouping, column by column"),
        "subtract_regroup":    PriorConfig(3.5, "Procedure: talk through a multi-digit subtraction WITH regrouping — say the move, then each difference"),
    },
    # The second "DI for Older Learners" pack (brief 2026-09-07 concept 3): a
    # RULE and a CASE, the child says what follows and how they know, judged
    # aloud on meaning. The shapes are the modes: affirm the antecedent (the
    # G3 floor) < deny the consequent < recognize that the rule cannot tell
    # (affirming the consequent is the signature error — the G4-5 reasoning
    # standard, and the bucket the class exists for).
    "di-deduction": {
        "conclude":    PriorConfig(2.5, "Deduction: apply a rule to a named member and say what follows"),
        "deny":        PriorConfig(3.5, "Deduction: rule a thing out because it lacks what every member has, and say why"),
        "cannot_tell": PriorConfig(4.5, "Deduction: recognize that having the property does not make it a member — the rule cannot tell"),
    },
    # The third "DI for Older Learners" pack (brief 2026-09-07 concept 4): the
    # Connecting Math Concepts number family. The child PLACES the big number
    # at the arrowhead by hand, then SAYS the family ("twelve plus box equals
    # twenty"), then add/subtract, then the answer. The step list is the mode:
    # place + work (G1-2) < place + say the family + operation + work (G2-3) <
    # name the story kind first (G3-4).
    "di-word-problem-setup": {
        "find_big_number":    PriorConfig(2.5, "Setup: place the big number of an addition/subtraction story, then work it"),
        "build_family":       PriorConfig(3.5, "Setup: place the big number, say the number family with a box, choose add/subtract, work it"),
        "classify_and_build": PriorConfig(4.5, "Setup: name the story kind (comparison/change/part-whole), then build the family and work it"),
    },
    "phoneme-explorer": {
        # DI modality (2026-08-11): every mode is answered ALOUD and judged by
        # the live tutor in-band — the 4-choice grids died as costumes. segment
        # is now "say how many sounds" (the word is never printed, so letters
        # cannot be counted). βs unchanged.
        "isolate":    PriorConfig(1.5, "Recognition: hear a sound + 4-word menu, SAY the word with that initial sound"),
        # Auditory closed-set recognition at the word edge. Slightly above
        # initial isolation because the learner must hold the whole CVC word;
        # below medial extraction because the target remains at an edge.
        "ending":     PriorConfig(1.75, "Recognition: hear a CVC word + picture-only spoken menu, SAY the word with the same FINAL phoneme"),
        # 2026-09-05 supply fix (lesson-bench item 23): no mode tested the MIDDLE
        # vowel, so K "identify the short a sound in spoken words" objectives had
        # nowhere to land. Same closed-set act as isolate, one step further into
        # the word — the target is coarticulated rather than at the edge, so it
        # sits just above isolate and just below blending.
        "medial":     PriorConfig(2.0, "Recognition: hear a CVC word + 4-word menu, SAY the word with the same MIDDLE vowel"),
        "blend":      PriorConfig(2.5, "Guided: hear the phonemes one at a time, SAY the blended word"),
        "segment":    PriorConfig(3.5, "Application: hear a word (never printed), SAY how many sounds it has"),
        "manipulate": PriorConfig(5.0, "Production: hear a word and one sound change, SAY the new word"),
    },
    "word-workout": {
        "real_vs_nonsense": PriorConfig(2.5, "Spoken production: read and say the real word"),
        "picture_match":    PriorConfig(2.5, "Guided: match decoded word to picture"),
        "word_chains":      PriorConfig(4.0, "Spoken production: read each word in a one-letter-change chain"),
        "read_inflected":   PriorConfig(4.5, "Spoken production: cold-read common -s, -ing, and -ed endings"),
        "read_compound":    PriorConfig(4.5, "Spoken production: cold-read familiar two-part compounds"),
        "choose_in_context": PriorConfig(5.0, "Two-stage application: read near words, then choose the sentence fit"),
        "sentence_reading": PriorConfig(5.5, "Spoken production: read a sentence and answer separately"),
    },
    "word-sorter": {
        "binary_sort":  PriorConfig(1.5, "Sort word cards into 2 labeled buckets"),
        "ternary_sort": PriorConfig(2.5, "Sort word cards into 3 labeled buckets"),
        "match_pairs":  PriorConfig(3.5, "Match word pairs (singular→plural, antonyms, etc.)"),
    },
    "word-builder": {
        "build_affix":     PriorConfig(2.1, "Open build: make any word for a stated meaning from prefix/root/suffix cards"),
        "simple_affix":    PriorConfig(1.5, "Simple: single prefix or suffix + common root"),
        "compound_affix":  PriorConfig(3.0, "Compound: prefix + root + suffix combinations"),
        "greek_latin":     PriorConfig(5.0, "Academic: Greek/Latin morpheme construction"),
        "multi_morpheme":  PriorConfig(7.0, "Advanced: complex multi-morpheme words"),
    },
    "decodable-reader": {
        "literal":   PriorConfig(1.5, "Recall a fact stated directly in the passage"),
        "sequence":  PriorConfig(2.5, "Order of events or stated cause/effect"),
        "inference": PriorConfig(3.5, "Deduce something the text implies but does not state"),
        "main_idea": PriorConfig(4.0, "Synthesize the passage's central message"),
    },
    "cvc-speller": {
        # Betas unchanged by the 2026-08-10 DI port; the descriptions are not.
        # fill_vowel stopped being recognition when its two printed vowel
        # options were deleted (one of them was the answer) — the middle sound
        # is now produced aloud, open-set. word_sort's spread over fill_vowel is
        # no longer bucket-tapping vs option-tapping: both ask for the same
        # spoken sound, and word_sort is harder because its pool MIXES two
        # vowels, so the answer changes from word to word instead of repeating.
        "fill_vowel": PriorConfig(1.5, "Production: say the middle sound of a heard CVC word, one vowel focus"),
        "spell_word": PriorConfig(2.5, "Guided: spell full CVC word in Elkonin boxes"),
        "make_word":  PriorConfig(2.6, "Open build: make any real CVC word that fits a vowel or rhyme ask"),
        "word_sort":  PriorConfig(3.5, "Discrimination: say the middle sound across a pool mixing two vowels"),
    },
    "picture-vocabulary": {
        # DI modality (2026-08-11): tutor-judged loop in every mode. Four modes
        # are spoken production with no printed options (the old chips leaked
        # the answer); receptive_match and association are tutor-judged TAPS on
        # emoji-only cards — association because open-set spoken production is
        # a blocked response class, not because it is easier. βs unchanged.
        "receptive_match": PriorConfig(1.5, "Receptive vocabulary — hear a word, tap the matching picture (tutor verdict advances)"),
        "naming":          PriorConfig(2.5, "Expressive naming — see a picture, say the word aloud (live-judged, no word chips)"),
        "association":     PriorConfig(3.0, "Word associations — tap the picture that goes with a shown thing (sock→shoe; closed set, tutor verdict)"),
        "opposite":        PriorConfig(3.5, "Word relationships — produce the opposite aloud (live-judged; base word said back = signature error)"),
        "sentence_frame":  PriorConfig(5.0, "Vocabulary in context — say the missing word of a spoken sentence frame (live-judged)"),
        "gradable_scale":  PriorConfig(6.0, "Gradable vocabulary — say the missing rung of a spoken low→high word gradient (live-judged)"),
        "pair_build":      PriorConfig(3.6, "Open build: tap two of eight pictures that are opposites or go together; alike / same-kind decoys"),
    },
    "oral-sentence-studio": {
        "describe_scene":           PriorConfig(3.5, "Spoken production: describe a visible scene in one sentence using two shown words"),
        "guided_writing_rehearsal": PriorConfig(4.0, "Spoken production: rehearse the sentence for the next step of a class writing piece"),
        "use_story_words":          PriorConfig(5.0, "Transfer: reuse two words heard in a story in a new sentence, no copying"),
        "ask_question":             PriorConfig(3.0, "Open speech: ask a question about something hidden in a picture (tutor-judged, no code key)"),
        "say_why":                  PriorConfig(4.0, "Open speech: take a position on an opinion and give a fitting reason"),
        "two_voices":               PriorConfig(4.5, "Open speech: one line of dialogue for each of two pictured characters"),
    },
    "story-talk": {
        "who_what_where": PriorConfig(2.0, "Literal recall — answer who/what/where from a read-aloud story"),
        "feeling_check":  PriorConfig(3.0, "Emotion inference — how a character felt from story events (not stated)"),
        "why_because":    PriorConfig(4.0, "Causal inference — why something happened in the story"),
    },
    "interactive-book": {
        "find-feature":    PriorConfig(1.5, "Direct manipulation: locate a printed book feature on a picture-rich page"),
        "read-focus-word": PriorConfig(2.5, "Constructed oral response: continue a tutor-led sentence with one underlined word"),
    },
    "character-web": {
        "trait_id":         PriorConfig(1.5, "Identify traits from a character's actions and words"),
        "trait_evidence":   PriorConfig(2.5, "Support trait claims with text evidence quotes"),
        "relationship_map": PriorConfig(3.5, "Analyze how character relationships drive the plot"),
        "character_change": PriorConfig(4.5, "Analyze a dynamic character's development and its cause"),
    },
    "genre-explorer": {
        "identify_basic": PriorConfig(2.0, "Binary fiction vs nonfiction recognition"),
        "classify_genre": PriorConfig(3.0, "Multi-way classification among specific genres"),
        "compare_genres": PriorConfig(4.5, "Contrast two genres on the same topic"),
    },
    "evidence-finder": {
        "locate_evidence":            PriorConfig(2.5, "Find explicit, directly-stated evidence for one claim"),
        "match_evidence_to_claim":    PriorConfig(3.5, "Assign evidence to the correct of two claims"),
        "evaluate_evidence_strength": PriorConfig(4.5, "Rate evidence strength and justify it (CER)"),
    },
    "story-planner": {
        "story_structure":     PriorConfig(2.0, "Sequence the narrative arc: beginning-middle-end"),
        "character_setting":   PriorConfig(3.0, "Develop a believable character and a vivid setting"),
        "conflict_resolution": PriorConfig(3.5, "Plan a central conflict and a connected resolution"),
        "theme_craft":         PriorConfig(5.0, "Weave theme, dialogue, and craft into the plan"),
    },
    # -----------------------------------------------------------------
    # Engineering primitives
    # -----------------------------------------------------------------
    "tower-stacker": {
        "build_tall":      PriorConfig(2.5, "Open build: a tower that reaches the goal line and stands"),
        "build_few":       PriorConfig(3.0, "Open build: reach the goal line with no more than N pieces"),
        "build_windproof": PriorConfig(3.5, "Open build: reach the goal line and stand in a strong wind"),
        # Sessions generated before the eval modes (one open tower with a wind test).
        "default":         PriorConfig(3.0, "Build stable tower"),
    },
    "bridge-builder":             {"default": PriorConfig(4.0, "Build load-bearing bridge")},
    "lever-lab": {
        "build_balance": PriorConfig(2.5, "Open build: seat kids so a seesaw balances by weight x distance, then a different way"),
        "build_lift":    PriorConfig(3.2, "Open build: place a fulcrum and a lighter helper so a lever lifts a rock"),
        "default":       PriorConfig(3.5, "Balance a lever"),
    },
    "pulley-system":              {"default": PriorConfig(4.0, "Design pulley system")},
    # Keyed by the component id (was "gear-train", which no primitive sends, so the prior never matched).
    "gear-train-builder": {
        "build_direction": PriorConfig(2.0, "Open build: a gear train whose last gear turns a given way"),
        "build_speed":     PriorConfig(2.8, "Open build: a gear train whose last gear turns faster or slower"),
        "build_ratio":     PriorConfig(3.6, "Open build: a gear train whose last gear turns an exact number of times"),
        "default":         PriorConfig(2.8, "Build a gear train"),
    },
    "ramp-lab": {
        "compare_conditions": PriorConfig(-1.0, "Compare matched ramp conditions one variable at a time"),
        "find_threshold":     PriorConfig(0.0, "Measure the least push that moves a fixed load"),
        "plan_fair_test":     PriorConfig(0.75, "Plan a controlled ramp test isolating one requested variable"),
        "design_with_budget": PriorConfig(1.5, "Design the steepest feasible ramp under a force budget"),
        "explain_from_trials": PriorConfig(2.5, "Explain a changed ramp condition using two recorded trial results"),
    },
    "hydraulics-lab": {
        "predict": PriorConfig(-1.0, "Predict hydraulic outcomes before testing"),
        "observe": PriorConfig(0.0, "Watch fluid particles and explain pressure transmission"),
        "adjust":  PriorConfig(1.0, "Set piston sizes and forces to achieve specific outputs"),
    },
    "transport-challenge": {
        "single_constraint":  PriorConfig(-1.5, "One limit: the one vehicle whose trips and total keep it"),
        "multi_constraint":   PriorConfig(0.0, "Two limits: the one vehicle that keeps both"),
        "full_optimization":  PriorConfig(1.5, "Three limits, none kept by all: the vehicle breaking only one"),
    },
    "train-yard": {
        "match_car":   PriorConfig(-1.5, "Match the car to the cargo; counts and engines given"),
        "enough_cars": PriorConfig(-0.5, "Car given; couple the fewest cars that hold the load"),
        "enough_pull": PriorConfig(0.3, "Cars given; add the fewest engines that climb the hill"),
        "build_train": PriorConfig(0.8, "Build the Train"),
    },
    "open-builder": {
        "build_to_goal": PriorConfig(0.0, "Build to the goal"),
    },
    "world-globe": {
        "find_place": PriorConfig(-1.0, "Spin a real globe with one finger and tap a named continent, country or state"),
        "true_size": PriorConfig(-0.5, "Slide one place over another on the globe at true size and choose the one that is really bigger"),
        "place_piece": PriorConfig(0.0, "Drag a continent, country or state, cut out in its true shape and size, to where it belongs on the globe"),
        "name_place": PriorConfig(0.5, "Say the name of the continent, country or state that glows on the globe"),
        "mystery_place": PriorConfig(1.0, "Work out which country or state fits checked clues about its land, life and neighbors, and tap it"),
        "fly_in": PriorConfig(1.5, "Fly from space to a place through what holds it: tap its continent, then its country, then the state"),
        "neighbors": PriorConfig(2.0, "Tap every country or state that shares a border with the glowing one, all the way around"),
    },
    "map-explorer": {
        "find_on_globe": PriorConfig(-1.0, "Spin a globe and tap a named continent or ocean"),
        "find_by_direction": PriorConfig(-0.5, "Find the place in a named compass direction from another place on a town map"),
        "name_direction": PriorConfig(0.0, "Tap the compass arm that points from one place to another on a town map"),
        "world_direction": PriorConfig(0.5, "Tap the continent or ocean just north, south, east or west of a named continent"),
        "build_route": PriorConfig(1.0, "Plan a trip between two places on a town map with compass steps"),
    },
    "construction-site-diorama": {
        "load_truck": PriorConfig(-1.0, "Work the excavator to load a dump truck with the right number of scoops"),
    },
    "skid-steer-yard": {
        "match_attachment": PriorConfig(-1.5, "Pick the skid steer attachment a job needs"),
        "set_levers": PriorConfig(-0.5, "Set a skid steer's left and right wheel levers to turn it to face a thing"),
    },
    "airplane-diorama": {
        "find_part": PriorConfig(-1.5, "Find a part of a 3D jet and tap it"),
        "flight_plan": PriorConfig(0.5, "Load the fuel tanks a trip needs plus a spare, then fly it"),
    },
    "propulsion-lab": {
        "predict":    PriorConfig(-1.0, "Predict propulsion outcomes before testing"),
        "observe":    PriorConfig(0.0, "Watch particles and explain Newton's Third Law"),
        "experiment": PriorConfig(1.0, "Design experiments comparing propulsion in different mediums"),
    },
    "construction-sequence-planner": {
        "sequence":         PriorConfig(-1.0, "Tap 3-5 jobs in a straight chain into build order; needs hidden"),
        "dependency_chain": PriorConfig(0.0, "Order 4-6 jobs whose cards show their needs, one needing two"),
        "parallel":         PriorConfig(1.0, "Plan 5-7 one-week jobs into weeks to meet a deadline"),
        "critical_path":    PriorConfig(2.0, "Fewest weeks a branching build takes: the critical path"),
    },
    "wheel-axle-explorer":        {"default": PriorConfig(3.0, "Explore wheel-axle force multiplication")},
    "shape-strength-tester":      {"default": PriorConfig(3.5, "Test shape rigidity under load")},
    "foundation-builder":         {"default": PriorConfig(3.5, "Design foundations for soil/load")},
    "excavator-arm-simulator":    {"default": PriorConfig(3.5, "Control multi-jointed excavator arm")},
    "dump-truck-loader": {
        "load":       PriorConfig(-1.0, "Haul N loads; find the binding meter by doing"),
        "predict":    PriorConfig(0.0, "Call which meter fills first before loading"),
        "plan_trips": PriorConfig(1.5, "Clear a pile; reason the trip count from density"),
    },
    "blueprint-canvas":           {"default": PriorConfig(3.5, "Draw technical floor plans and elevations")},
    "flight-forces-explorer": {
        "predict": PriorConfig(-1.0, "Predict flight outcomes before testing"),
        "observe": PriorConfig(0.0, "Watch particles and explain forces"),
        "adjust":  PriorConfig(1.0, "Set controls to achieve specific flight states"),
    },
    "airfoil-lab":                {"default": PriorConfig(4.0, "Reshape airfoil and observe lift changes")},
    "vehicle-comparison-lab": {
        "metric_leader":      PriorConfig(2.5, "Read one metric and identify the leading vehicle"),
        "evidence_choice":     PriorConfig(3.0, "Choose a vehicle and cite the supporting metric"),
        "constraint_tradeoff": PriorConfig(5.0, "Filter by constraints and justify a priority trade-off"),
    },
    "propulsion-timeline":        {"default": PriorConfig(3.0, "Sequence transportation milestones")},
    "paper-airplane-designer":    {"default": PriorConfig(3.0, "Design, test, and iterate paper airplanes")},
    "engine-explorer":            {"default": PriorConfig(3.5, "Explore living engine particle simulation")},
    "vehicle-design-studio":      {"default": PriorConfig(4.0, "Design vehicle, test, analyze, iterate")},
    # -----------------------------------------------------------------
    # Biology primitives
    # -----------------------------------------------------------------
    "wonder-walk": {
        "which-one": PriorConfig(-1.5, "After a scene teaches the idea, tap which picture fits it"),
        "how-many":  PriorConfig(0.8, "Tap the drawn group with the number the tutor says (K.CC.B.5)"),
        "more-fewer": PriorConfig(1.5, "Tap the drawn group with more, fewer, the same or one more than another (K.CC.C.6)"),
        "count-out": PriorConfig(1.2, "Move a number of objects from a pile into a basket (K.CC.B.5)"),
        "add-take":  PriorConfig(1.5, "A join or leave story; tap how many now (K.OA.A.1-2)"),
        "parts":     PriorConfig(2.0, "Split a number onto two plates, or fill a ten-frame to 10 (K.OA.A.3-4)"),
        "teens":     PriorConfig(2.0, "A full ten-frame and some more (K.NBT.A.1)"),
        "sort-count": PriorConfig(1.0, "Sort by colour or kind, then count (K.MD.B.3)"),
        "count-on":  PriorConfig(1.8, "Count on from a hidden group (K.CC.A.2)"),
        "rhyme": PriorConfig(-0.5, "Tap the picture that rhymes with a heard word, or sort pictures by the word they rhyme with (RF.K.2a)."),
        "first-sound": PriorConfig(-0.3, "Tap or sort pictures by their first sound, said by the tutor or heard in a word (RF.K.2d)."),
        "last-sound": PriorConfig(0.6, "Tap or sort pictures by their last sound (RF.K.2d)."),
        "middle-sound": PriorConfig(1.4, "Tap the CVC picture with the vowel sound the tutor says in the middle (RF.K.2d)."),
        "syllables": PriorConfig(0.0, "Tap or sort pictures by how many claps their word has (RF.K.2b)."),
        "blend": PriorConfig(0.8, "The tutor says a word in parts (onset and rime, or every sound); tap the picture it makes (RF.K.2b-d)."),
        "change-sound": PriorConfig(1.8, "Say a word, change one sound, tap the new word (RF.K.2e)."),
        "letter-name": PriorConfig(-0.8, "Tap the letter the tutor names, or the small letter that matches a big one (RF.K.1d)."),
        "letter-sound": PriorConfig(0.3, "Tap the letter for a sound, or for the first sound of a picture (RF.K.3a-b)."),
        "spell-word": PriorConfig(1.6, "Put letter tiles in order to spell a pictured CVC word (L.K.2c-d)."),
        "word-kinds": PriorConfig(-1.0, "Sort or tap pictures by kind (food, animals, things we wear), or doing-words from things (L.K.5a, L.K.1b)."),
        "one-many": PriorConfig(-0.2, "Hear cat or cats; tap the card that shows one or many (L.K.1c)."),
        "where-is": PriorConfig(-0.4, "Hear in, on, under or next to; tap the card that shows it (L.K.1e)."),
        "story-detail": PriorConfig(0.2, "The tutor tells a 2-3 event story; tap who, what or where (RL.K.1, RL.K.3, SL.K.2)."),
        "story-order": PriorConfig(0.9, "Put the story pictures on a track in the order they happened (RL.K.2)."),
        "sentence": PriorConfig(0.8, "Word cards and a sentence: build it, complete it, or find who it is about and what they do (L.K.1b, L.K.1f, L.K.2b)."),
        "default":   PriorConfig(-1.5, "Kindergarten picture walk"),
    },
    "classification-sorter": {
        "sort":    PriorConfig(2.5, "Sort each organism or trait into its group by the rule"),
        # Sessions generated before the mode was registered (no pinned mode) are the same task.
        "default": PriorConfig(2.5, "Sort organisms into categories"),
    },
    "life-cycle-sequencer": {
        "sequence": PriorConfig(3.0, "Order every stage of a life cycle or process"),
        "default":  PriorConfig(3.0, "Sequence biological life stages"),
    },
    "buoyancy-harbor": {
        "drop_test": PriorConfig(-0.5, "Test two things in water, then use them to decide if a thing of the same stuff floats or sinks"),
        "find_the_rule": PriorConfig(0.5, "Test a few things, then sort untested things of the same stuff into float or sink and pick what decides it (material, not size or weight)"),
        "make_it_float": PriorConfig(1.0, "Reshape a sinking clay ball (shape only) until the same clay floats, then carries pennies"),
        "build_boat": PriorConfig(1.5, "Open build: make a boat (foil, clay or craft sticks; shape and size) that carries N pennies, testing it in water"),
        "cargo_two_designs": PriorConfig(2.5, "Build two boats (one change apart from medium), predict, test both to the sink, and say which carried more from the tests"),
        "salt_water": PriorConfig(3.0, "Stir salt into water until the named foods float and the others stay down"),
    },
    "circuit-workbench": {
        "light_it": PriorConfig(-0.5, "Wire a battery and a bulb into a closed loop so the bulb lights (two bulbs at hard: only the named one)"),
        "find_the_break": PriorConfig(0.5, "A dark circuit has one broken part (dead battery, burnt-out bulb, loose clip): test one part at a time and name it"),
        "conductor_test": PriorConfig(1.0, "Test everyday things across a gap in a circuit, then call untested things: metal conducts whatever it looks like"),
        "magnet_test": PriorConfig(1.5, "Grade 3: test what a magnet pulls, then decide about untested things: iron and steel, not every metal"),
        "add_a_switch": PriorConfig(1.8, "Wire a switch into the loop so it turns the bulb on and off"),
        "build_device": PriorConfig(2.5, "Open build: choose parts from a tray and wire a working device (fan, night light, doorbell, lighthouse)"),
        "two_bulbs": PriorConfig(3.2, "Grade 4: wire two bulbs in a row (series) or side by side (parallel) and test by taking one out"),
    },
    "volcano-island": {
        "kitchen_volcano": PriorConfig(-0.5, "Baking soda and vinegar volcanoes: change one amount, erupt both, say which foam went higher"),
        "cool_the_rock": PriorConfig(3.0, "Grades 4-5: cool lava underground, on the surface or in the sea, read crystals, glass or holes, and say where a found rock cooled"),
        "save_the_village": PriorConfig(2.5, "Open build: place rock walls on a slope map so lava flowing downhill misses the village; test with eruptions"),
        "layers_over_time": PriorConfig(2.0, "Grade 4: erupt and watch the new layer go on top, then order a volcano cutaway's layers oldest first; a lava crack is younger than what it cuts"),
        "runny_or_sticky": PriorConfig(1.2, "Erupt real volcanoes' magma: runny flows, thick and gassy explodes, thick and calm makes a dome; call a new one"),
    },
    "machine-workshop": {
        "spin_to_push": PriorConfig(1.4, "Build the part of a real machine that turns spinning into up-and-down: crank and rod or cam and follower, sized to the stroke"),
    },
    "marble-run-park": {
        "make_the_loop": PriorConfig(1.8, "Run a marble from ramp pegs and find the (lowest) start that makes a loop-the-loop: level with the top is not enough"),
    },
    "wave-tank": {
        "knock_it_down": PriorConfig(2.2, "Change ONE paddle setting (push size or push speed) so a wave carries enough energy to knock a tower down: taller and closer-together waves carry more"),
    },
    "ecosystem-diorama": {
        "plant_needs":     PriorConfig(-1.5, "Give a potted plant sunlight, water and soil, then watch it grow"),
        "sun_test":        PriorConfig(-1.0, "Run a fair sun test in the island tank and read which thing got warmer"),
        "season_behavior": PriorConfig(-0.5, "Move each animal to where it spends the winter"),
        "season_from_log": PriorConfig(0.0, "Name the season from a month of picture weather and the weather that shows it"),
        "compare_logs":    PriorConfig(0.5, "Compare two picture weather logs: more of a weather, or warmer"),
        "keep_it_cool":    PriorConfig(1.0, "Design shade that keeps a treat below the cool line while the sun crosses the sky"),
    },
    "habitat-diorama": {
        "observe": PriorConfig(2.5, "Identify an organism from an ecological clue"),
        "connect": PriorConfig(3.5, "Complete an ecological relationship"),
        "predict": PriorConfig(5.0, "Predict a population response to change"),
        "restore": PriorConfig(6.5, "Restore a disrupted habitat relationship"),
        "defend": PriorConfig(8.0, "Defend an ecosystem claim with visible evidence"),
        "build_habitat": PriorConfig(6.6, "Build a habitat that meets every need of a named animal (open build)"),
    },
    "bio-compare-contrast":       {"default": PriorConfig(3.5, "Compare biological entities")},
    "bio-process-animator":       {"default": PriorConfig(3.5, "Animate and comprehend biological process")},
    "microscope-viewer":          {"default": PriorConfig(4.0, "Label structures under microscope")},
    "adaptation-investigator":    {"default": PriorConfig(3.5, "Connect trait to function to environment")},
    "practice-studio": {
        "practice": PriorConfig(0.5, "K-5: items an agent assembles for the objective (choose, sort, order)"),
    },
    "agent-canvas": {
        "canvas": PriorConfig(1.0, "K-8: a canvas an agent writes and plays for the objective; the learner operates it until its goal check passes"),
    },
    "body-workshop": {
        "deliver_oxygen": PriorConfig(0.2, "K-5: tap body parts into the path oxygen takes through a real animal (into the body K-3; on to a muscle 4-5)"),
        "fuel_the_body": PriorConfig(0.4, "K-5: tap body parts into the path food takes through a real animal: mouth, stomach or gizzard, intestines, blood (heart to a muscle at 4-5)"),
    },
    "cell-builder": {
        "cell_inventory":      PriorConfig(2.5, "Discriminate structures that belong in a target cell"),
        "organelle_placement": PriorConfig(3.5, "Place organelles in best-fit model regions"),
        "structure_function":  PriorConfig(5.0, "Map organelles to scientific functions"),
        "cell_specialization": PriorConfig(6.5, "Tune organelle abundance for a specialized cell mission"),
    },
    "inheritance-lab":            {"default": PriorConfig(5.0, "Punnett square and trait prediction")},
    "dna-explorer":               {"default": PriorConfig(5.0, "DNA structure exploration")},
    "protein-folder":             {"default": PriorConfig(5.5, "Protein folding and mutation effects")},
    "energy-cycle-engine":        {"default": PriorConfig(4.5, "Photosynthesis/respiration coupling")},
    "food-web-builder": {
        "complete_web": PriorConfig(3.5, "Construct food web: draw every feeding relationship"),
        "build_chain":  PriorConfig(3.6, "Open build: make a food chain of N living things ending at a named consumer"),
        # Sessions generated before the eval modes were split (no pinned mode) are the whole-web task.
        "default":      PriorConfig(3.5, "Construct food web"),
    },
    "evolution-timeline":         {"default": PriorConfig(4.0, "Navigate deep-time evolutionary events")},
    # -----------------------------------------------------------------
    # Chemistry primitives
    # -----------------------------------------------------------------
    "molecule-viewer": {
        "explore":  PriorConfig(-1.0, "Click atoms and identify elements in the molecule"),
        "identify": PriorConfig(0.5, "Name bond types and molecular geometry"),
        "analyze":  PriorConfig(2.0, "Explain bonding patterns and predict molecular shape"),
    },
    "periodic-table": {
        "explore":  PriorConfig(-1.0, "Navigate the table and recall basic element facts"),
        "identify": PriorConfig(0.5, "Identify elements by properties or position"),
        "trend":    PriorConfig(2.0, "Predict properties from periodic trends"),
    },
    "matter-explorer": {
        "sort":     PriorConfig(-1.0, "Sort familiar objects into solid, liquid, gas bins"),
        "property": PriorConfig(0.5, "Identify properties that determine state of matter"),
        # K-2 reversible vs irreversible change: harder than naming what a thing
        # does in a cup (it needs a change imagined and then run backwards),
        # easier than deducing a state from clues with the object withheld.
        "change":   PriorConfig(1.2, "Say whether an everyday change to a familiar object can be undone"),
        "mystery":  PriorConfig(2.0, "Classify tricky materials using property evidence"),
    },
    "reaction-lab": {
        "predict":  PriorConfig(-1.0, "Predict reaction outcomes before mixing"),
        "observe":  PriorConfig(0.5, "Identify signs of chemical vs physical change"),
        "explain":  PriorConfig(2.0, "Explain reactions using particle model and conservation of mass"),
    },
    "equation-balancer": {
        "simple":   PriorConfig(-0.5, "Count the atoms of one element on one side of a printed equation"),
        "guided":   PriorConfig(1.0, "Balance an equation where each element sits in one formula per side"),
        "complex":  PriorConfig(2.5, "Balance an equation with an element shared between two formulas on a side"),
    },
    "energy-of-reactions": {
        "classify":    PriorConfig(-0.5, "Classify reactions as exothermic or endothermic from diagrams"),
        "diagram":     PriorConfig(1.0, "Read activation energy and deltaH from enthalpy diagrams"),
        "bond_energy": PriorConfig(2.5, "Calculate deltaH from bond energies"),
    },
    "stoichiometry-lab": {
        "convert":  PriorConfig(-0.5, "Single-step gram <-> mole conversion using molar mass and a 1:1 mole ratio"),
        "limiting": PriorConfig(1.0, "Identify the limiting reagent from two given reactant masses"),
        "yield":    PriorConfig(2.5, "Compute theoretical yield in grams (and percent yield when actual is given)"),
    },
    "gas-laws-simulator": {
        "observe":   PriorConfig(-1.0, "Identify directional change of a variable when one input is altered (KMT-grounded)"),
        "predict":   PriorConfig(0.5,  "Predict numeric end-state value before applying a perturbation"),
        "calculate": PriorConfig(2.5,  "Solve for an unknown using PV=nRT or the combined gas law"),
    },
    "states-of-matter": {
        "observe":  PriorConfig(-1.0, "Observe particle behavior and name the state of matter"),
        "predict":  PriorConfig(0.5, "Predict state changes from temperature adjustments"),
        "compare":  PriorConfig(2.0, "Compare phase change points across substances"),
    },
    "mixing-and-dissolving": {
        "dissolve": PriorConfig(-1.0, "Test which substances dissolve and which do not"),
        "classify": PriorConfig(0.5, "Classify as solution, suspension, or mixture"),
        "separate": PriorConfig(2.0, "Choose correct separation technique and explain why"),
    },
    "atom-builder": {
        "build":        PriorConfig(-1.0, "Build a named element from protons, neutrons, electrons"),
        "identify":     PriorConfig(0.5, "Identify element from particle counts and fill electron shells"),
        "make_atom":    PriorConfig(1.0, "Open build: make any atom with an asked property (outer electrons, a full outer shell, a charge, two isotopes)"),
        "ion_isotope":  PriorConfig(2.0, "Create specific ions and isotopes"),
    },
    "molecule-constructor": {
        "build":    PriorConfig(-0.5, "Build simple molecules from a name or formula"),
        "make_molecule": PriorConfig(-0.4, "Make any molecule with the asked property; every atom uses all its bonds"),
        "identify": PriorConfig(1.0, "Identify molecules and write formulas from structure"),
        "predict":  PriorConfig(2.5, "Predict properties and shape from molecular structure"),
    },
    "ph-explorer": {
        "test":        PriorConfig(-1.0, "Test substances and sort as acid, base, or neutral"),
        "indicator":   PriorConfig(0.5, "Match indicator colors to pH ranges"),
        "neutralize":  PriorConfig(2.0, "Predict and achieve target pH through neutralization"),
    },
    "safety-lab": {
        "hazard":    PriorConfig(-1.0, "Spot hazards in a lab scene"),
        "ppe":       PriorConfig(0.5, "Select correct PPE for given experiment"),
        "emergency": PriorConfig(2.0, "Sequence emergency procedures and match GHS symbols"),
    },
    # -----------------------------------------------------------------
    # Astronomy primitives
    # -----------------------------------------------------------------
    "rocket-builder": {
        "can_it_lift":  PriorConfig(1.5, "Predict whether a rocket lifts off from its parts' weight blocks and push arrows"),
        "add_to_lift":  PriorConfig(2.5, "Choose the one part to add so a grounded rocket lifts off"),
        "on_budget":    PriorConfig(3.5, "Choose the rocket that lifts off and costs no more than a coin budget"),
        "reach_target": PriorConfig(5.0, "Predict which rocket flies highest: fuel, engine, weight, dropped tanks"),
    },
    "mission-planner": {
        "farther_closer":  PriorConfig(1.5, "Pick the place farthest or closest from Earth (Moon, Mars, asteroid belt, giants)"),
        "pick_window":     PriorConfig(2.5, "Pick the launch month needing least/most fuel from where the planets are"),
        "pack_days":       PriorConfig(3.5, "Food packs for a Moon trip: there, staying and home again, per astronaut"),
        "assist_tradeoff": PriorConfig(5.0, "Route with least fuel (flybys) that still arrives within a year limit"),
    },
    "orbit-mechanics-lab": {
        "pick_speed":   PriorConfig(1.5, "Tap the sideways push that makes a rocket fall back, circle or fly away"),
        "orbit_speed":  PriorConfig(2.5, "Tap the fastest/slowest rocket, or shortest/longest trip, by track distance"),
        "predict_burn": PriorConfig(3.5, "Predict what a push forward or backward does to a circling rocket's path"),
        "circularize":  PriorConfig(5.0, "Where and which way to fire once to turn a stretched loop into a circle"),
    },
    "light-shadow-lab": {
        "observe": PriorConfig(1.5, "Observe shadow changes by dragging sun"),
        "predict": PriorConfig(3.0, "Predict shadow direction and length"),
        "measure": PriorConfig(4.5, "Record and analyze shadow data"),
        "apply":   PriorConfig(6.0, "Reverse reasoning: determine time from shadow"),
    },
    "constellation-builder": {
        "guided_trace": PriorConfig(1.5, "Numbered dots — tap stars in order to trace constellation"),
        "free_connect": PriorConfig(3.0, "No numbers — identify and connect correct stars from field"),
        "identify":     PriorConfig(4.5, "Lines drawn — select correct constellation name"),
        "seasonal":     PriorConfig(6.0, "Identify constellations visible in a given season"),
    },
    "solar-system-explorer": {
        "identify":          PriorConfig(1.5, "Tap the named body in the live orbiting model"),
        "order_from_sun":    PriorConfig(2.5, "Tap by position out from the Sun — closest/farthest/Nth"),
        "classify":          PriorConfig(3.5, "Tap any member of a category — rocky, gas giant, dwarf"),
        "compare_attribute": PriorConfig(5.0, "Tap the extreme on an attribute — biggest, hottest, most moons"),
        "orbital_reasoning": PriorConfig(8.0, "Tap by orbital period — distance-to-year relationship"),
    },
    "telescope-simulator": {
        "find_by_look":    PriorConfig(1.5, "Tap the unnamed object in the view that matches a described look"),
        "brightest":       PriorConfig(2.5, "Tap the brightest of 2-4 objects drawn as bright as they shine"),
        "object_type":     PriorConfig(3.5, "Name the kind of object: moon, planet, star, cluster, nebula, galaxy"),
        "pick_instrument": PriorConfig(5.0, "Least powerful instrument that shows a named detail"),
    },
    "planetary-explorer": {
        "explore":  PriorConfig(1.5, "Basic recall after reading planet info"),
        "identify": PriorConfig(3.0, "Identify planets from descriptions"),
        "compare":  PriorConfig(4.5, "Compare properties across planets"),
        "apply":    PriorConfig(6.0, "Reasoning about why — apply knowledge"),
    },
    # -----------------------------------------------------------------
    # Physics primitives
    # -----------------------------------------------------------------
    "sound-wave-explorer": {
        "observe":  PriorConfig(1.5, "Tap objects, watch vibrations, answer MC about what produces sound"),
        "predict":  PriorConfig(3.0, "Adjust force/speed, predict pitch/volume change before hearing"),
        "classify": PriorConfig(4.5, "Compare objects/materials, rank by pitch or sort by sound travel"),
        "apply":    PriorConfig(6.0, "Reverse reasoning — hear a sound, identify the force/speed/medium"),
    },
    "push-pull-arena": {
        "observe":  PriorConfig(1.5, "Push/pull an object, answer MC about what happened"),
        "predict":  PriorConfig(3.0, "Predict movement given weight + push strength"),
        "compare":  PriorConfig(4.5, "Compare two objects/surfaces by effort needed"),
        "design":   PriorConfig(6.0, "Set up forces to achieve a goal"),
    },
    "race-track-lab": {
        "observe":    PriorConfig(1.5, "Watch race, answer who won or who was fastest"),
        "predict":    PriorConfig(3.0, "Set speeds, predict winner before race runs"),
        "measure":    PriorConfig(4.5, "Count grid squares traveled, compare distances in same time"),
        "calculate":  PriorConfig(6.0, "Given distance and time, compute speed"),
        "graph":      PriorConfig(7.5, "Generate position-time graph, identify velocity from slope"),
    },
    "gravity-drop-tower": {
        "observe":    PriorConfig(1.5, "Drop objects, answer what happened / direction"),
        "predict":    PriorConfig(3.0, "Predict which lands first with/without air resistance"),
        "compare":    PriorConfig(4.5, "Drop from different heights, rank landing order"),
        "measure":    PriorConfig(6.0, "Time the fall, measure height, discover fall time relationship"),
        "calculate":  PriorConfig(7.5, "Use h = ½gt² to predict fall time, compute impact velocity"),
    },
    # -----------------------------------------------------------------
    # Core / general-content primitives
    # -----------------------------------------------------------------
    "fast-fact": {
        "recognize": PriorConfig(2.5, "Translate a visible or symbolic cue into its matching name or value"),
        "recall":    PriorConfig(3.5, "Retrieve one directly requested fact without an answer-bearing cue"),
        "apply":     PriorConfig(5.0, "Use a known fact in a short context or reverse association"),
    },
    "fact-file": {
        "explore":  PriorConfig(1.5, "Guided exploration with easy recall questions"),
        "recall":   PriorConfig(3.5, "Unguided recall, mix of easy and medium"),
        "apply":    PriorConfig(5.0, "Inference and synthesis across sections"),
    },
    "how-it-works": {
        "guided":   PriorConfig(1.5, "Guided walkthrough with identify questions"),
        "sequence": PriorConfig(3.5, "Sequence ordering and identify questions"),
        "predict":  PriorConfig(5.5, "Predict next step and explain reasoning"),
    },
    "timeline-explorer": {
        "explore":  PriorConfig(1.5, "Guided exploration with identify questions"),
        "order":    PriorConfig(3.5, "Chronological ordering and identify questions"),
        "connect":  PriorConfig(5.5, "Cause-effect matching and date placement"),
    },
    # -----------------------------------------------------------------
    # History / social studies primitives (C3 framework)
    #
    # One era per session, explored through 3 lenses. The ladder walks the
    # historian's moves, not a number range: locate the detail in its lens →
    # place it in time against today → contrast it against the era before →
    # explain what caused the change. Each rung removes an anchor the rung
    # below could lean on (the lens card, then lived present-day experience,
    # then description itself).
    # -----------------------------------------------------------------
    "era-explorer": {
        "lens_id":         PriorConfig(2.0, "Locate: which lens of the era card does this life detail come from"),
        "era_sort":        PriorConfig(3.5, "Classify: life detail true only in the era, only today, or in both"),
        "era_compare":     PriorConfig(5.0, "Contrast: life detail belongs to this era, the preceding era, or both"),
        "cause_of_change": PriorConfig(6.5, "Causation: pick the technological/economic/political cause of a change"),
    },
    # The PRD's own three phases for one causal chain, not three sizes of one
    # task. Each rung asks a different question over IDENTICAL content: is this
    # even a cause, in what order did the causes have to happen, and which end
    # of the chain is the root. The climb is the reasoning, not the card count -
    # chain LENGTH is grade fidelity and is spoken for elsewhere.
    "cause-effect-chain": {
        "identify_cause":    PriorConfig(2.0, "Locate: pick the causes of the outcome out of a bank salted with a consequence and inert background"),
        "build_chain":       PriorConfig(3.5, "Sequence: order every cause so each one made the next possible"),
        "root_vs_proximate": PriorConfig(6.0, "Analyze: name the root cause, or the proximate one, over a chain of the same cards"),
    },
    "vocabulary-explorer": {
        "explore":  PriorConfig(1.5, "Guided exploration with term matching"),
        "recall":   PriorConfig(3.5, "Unguided recall with matching and fill-in-blank"),
        "apply":    PriorConfig(5.5, "Contextual usage and fill-in-blank"),
    },
    # -----------------------------------------------------------------
    # Digital skills primitives
    # -----------------------------------------------------------------
    "digital-skills-sim": {
        "click":  PriorConfig(-1.5, "Click accuracy and speed practice"),
        "drag":   PriorConfig(-1.0, "Drag objects to target zones"),
        "type":   PriorConfig(-0.5, "Find and press the correct key"),
    },
    # -----------------------------------------------------------------
    # Calendar primitives
    # -----------------------------------------------------------------
    "calendar-explorer": {
        "identify": PriorConfig(-1.5, "Find specific dates on calendar"),
        "mark_events": PriorConfig(-1.0, "Place a named event marker on its requested calendar date"),
        "day_sequence": PriorConfig(-0.5, "Say successive days in a live-judged spoken chain"),
        "count":    PriorConfig(0.0, "Count specific days or days between dates"),
        "month_sequence": PriorConfig(0.5, "Say successive months in a live-judged spoken chain"),
        "day_offset": PriorConfig(1.0, "Count forward up to seven days from a named weekday"),
        "interval_count": PriorConfig(1.25, "Count an explicit interval between two marked dates"),
        "pattern":  PriorConfig(1.5, "Discover and apply calendar patterns"),
    },
    "timeline-builder": {
        "sequence-daily":    PriorConfig(-1.5, "Order events within a day"),
        "sequence-yearly":   PriorConfig(0.0, "Order events across months/seasons"),
        "place-historical":  PriorConfig(1.5, "Place events on decade/century timelines"),
    },
    # -----------------------------------------------------------------
    # Core / meta-primitives
    # -----------------------------------------------------------------
    "deep-dive": {
        "explore":  PriorConfig(-1.5, "Mostly display blocks with 1-2 easy MC questions"),
        "recall":   PriorConfig(-0.5, "More MC questions testing direct recall"),
        "apply":    PriorConfig(0.5, "Data tables + MC requiring cross-referencing"),
        "analyze":  PriorConfig(1.5, "Hard MC + synthesis questions across blocks"),
    },
    # -----------------------------------------------------------------
    # Function Sketch primitives (per-mode β)
    # -----------------------------------------------------------------
    "function-sketch": {
        "classify-shape":    PriorConfig(1.5, "Identify if a curve is linear, quadratic, exponential, or periodic"),
        "identify-features": PriorConfig(2.0, "Mark roots, extrema, intercepts, asymptotes on a given curve"),
        "compare-functions": PriorConfig(2.5, "Two curves shown — identify which matches a description"),
        "sketch-match":      PriorConfig(3.5, "Place control points to sketch a described function"),
    },
    # -----------------------------------------------------------------
    # Distribution Explorer (probability workbench: explore → identify → compute)
    # -----------------------------------------------------------------
    "distribution-explorer": {
        "explore":          PriorConfig(1.0, "Concrete: free parameter manipulation with guided prompts (no graded answer)"),
        "identify":         PriorConfig(3.0, "Pictorial: identify distribution family from shape, moments, or scenario"),
        "compute_basic":    PriorConfig(4.5, "Transitional: single-distribution probability or moment calculation"),
        "compute_advanced": PriorConfig(6.5, "Symbolic: conditional/tail probabilities, percentile lookups, shape prediction"),
    },
    # -----------------------------------------------------------------
    # Math / derivation primitives
    # -----------------------------------------------------------------
    "practice-problem": {
        "derive_easy":   PriorConfig(-0.5, "Short 2-3 step derivation. Single rule application, simple algebra or arithmetic."),
        "derive_medium": PriorConfig(0.0,  "3-5 step derivation requiring multiple rule applications. Standard practice difficulty."),
        "derive_hard":   PriorConfig(0.7,  "4-6 step derivation requiring strategy choice (substitution, case split, identity selection)."),
    },
}

# Default prior for unregistered primitive_type/eval_mode combinations
DEFAULT_PRIOR_BETA = 3.0


def get_prior_beta(primitive_type: str, eval_mode: str) -> float:
    """Look up the prior beta for a (primitive_type, eval_mode) pair.

    Fallback chain: exact mode → 'default' mode → global default (3.0).
    """
    modes = PROBLEM_TYPE_REGISTRY.get(primitive_type)
    if modes is None:
        return DEFAULT_PRIOR_BETA
    config = modes.get(eval_mode) or modes.get("default")
    if config is None:
        return DEFAULT_PRIOR_BETA
    return config.prior_beta


def get_primitive_beta_range(primitive_type: str) -> Tuple[float, float]:
    """Get the (min_beta, max_beta) for a primitive type across all eval modes.

    Returns the range of prior betas for all registered modes of this primitive.
    For single-mode primitives, min == max.
    Falls back to (DEFAULT_PRIOR_BETA, DEFAULT_PRIOR_BETA) for unregistered types.
    """
    modes = PROBLEM_TYPE_REGISTRY.get(primitive_type)
    if not modes:
        return (DEFAULT_PRIOR_BETA, DEFAULT_PRIOR_BETA)
    betas = [config.prior_beta for config in modes.values()]
    return (min(betas), max(betas))


def get_item_key(primitive_type: str, eval_mode: str) -> str:
    """Generate the Firestore document ID for an item calibration doc.

    Example: get_item_key('ten-frame', 'subitize') → 'ten-frame_subitize'
    """
    return f"{primitive_type}_{eval_mode}"


def get_item_discrimination(
    primitive_type: str, eval_mode: str
) -> Tuple[float, float]:
    """Look up (a, c) for a (primitive_type, eval_mode) pair.

    Returns (discrimination_a, guessing_c).
    """
    prior = get_discrimination_prior(primitive_type, eval_mode)
    return (prior.a, prior.c)
