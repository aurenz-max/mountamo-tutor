/** The parts of the skeleton. It is all inside already, so it has no other view. */
export const views = {
  topics: ['skeleton', 'skeletons', 'bones in your body', 'bones in our body', 'your bones', 'our bones', 'human bones'],
  whole: { says: 'These are the bones inside you. There are about two hundred.' },
  parts: {
    says: 'Bones hold you up. They meet at joints, so you can bend.',
    shows: [
      { name: 'Skull', hue: 'amber', of: ['skull', 'jaw', 'teeth'], tells: 'It keeps your brain safe.' },
      { name: 'Ribs', hue: 'cyan', of: ['ribs', 'breastbone'], tells: 'They guard your heart and lungs.' },
      { name: 'Backbone', hue: 'purple', of: ['backbone'], tells: 'It holds you up and bends.' },
      { name: 'Arm bones', hue: 'blue', of: ['arm', 'collar'], tells: 'They help you reach and lift.' },
      { name: 'Hand bones', hue: 'orange', of: ['hand'], tells: 'They bend so you can hold things.' },
      { name: 'Hip bones', hue: 'pink', of: ['hips'], tells: 'They join your legs to your back.' },
      { name: 'Leg bones', hue: 'blue', of: ['leg'], tells: 'They are the longest bones you have.' },
      { name: 'Foot bones', hue: 'orange', of: ['foot'], tells: 'They help you stand and push off.' },
    ],
  },
};
