// Everything here is invented for the demo. Nothing is real.

// A simplified Coffee Taster's Flavor Wheel (after Spencer et al. 2016): seven groups, three notes each.
// "sweet" says how far each note leans sweet (+1) or bitter (-1); it drives the cup and the sound.
export const GROUPS = [
  { name: 'Fruity', colour: '#b5473c', notes: [['Berry', 0.6], ['Citrus', 0.3], ['Stone fruit', 0.6]] },
  { name: 'Floral', colour: '#b9718c', notes: [['Jasmine', 0.5], ['Rose', 0.5], ['Black tea', 0.0]] },
  { name: 'Sweet', colour: '#c98a3d', notes: [['Honey', 0.9], ['Brown sugar', 0.8], ['Vanilla', 0.8]] },
  { name: 'Nutty & cocoa', colour: '#8a5a3b', notes: [['Almond', 0.2], ['Hazelnut', 0.2], ['Chocolate', -0.3]] },
  { name: 'Spice', colour: '#a0522d', notes: [['Cinnamon', 0.1], ['Clove', -0.4], ['Pepper', -0.5]] },
  { name: 'Roasted', colour: '#4f3a2c', notes: [['Toast', -0.4], ['Malt', -0.1], ['Smoky', -0.8]] },
  { name: 'Fermented', colour: '#7a3b52', notes: [['Winey', 0.1], ['Rum', 0.2], ['Tart', -0.2]] },
]

export const NOTES = GROUPS.flatMap((group) => group.notes.map(([name, sweet]) => ({ name, sweet, group: group.name, colour: group.colour })))

export const BEANS = [
  { id: 'kiambu', name: 'Kiambu AA', origin: 'Kenya', process: 'Washed', roast: 'Light', price: 12.5, notes: ['Berry', 'Citrus', 'Brown sugar'] },
  { id: 'kochere', name: 'Kochere', origin: 'Ethiopia', process: 'Washed', roast: 'Light', price: 12, notes: ['Jasmine', 'Citrus', 'Black tea'] },
  { id: 'guji', name: 'Guji Natural', origin: 'Ethiopia', process: 'Natural', roast: 'Light', price: 13, notes: ['Berry', 'Winey', 'Vanilla'] },
  { id: 'huila', name: 'Huila Pink Bourbon', origin: 'Colombia', process: 'Washed', roast: 'Light–medium', price: 14, notes: ['Stone fruit', 'Honey', 'Rose'] },
  { id: 'cerrado', name: 'Cerrado', origin: 'Brazil', process: 'Natural', roast: 'Medium', price: 10, notes: ['Hazelnut', 'Chocolate', 'Brown sugar'] },
  { id: 'antigua', name: 'Antigua', origin: 'Guatemala', process: 'Washed', roast: 'Medium', price: 11, notes: ['Cinnamon', 'Almond', 'Honey'] },
  { id: 'aceh', name: 'Gayo', origin: 'Sumatra', process: 'Wet-hulled', roast: 'Medium–dark', price: 11, notes: ['Clove', 'Pepper', 'Smoky'] },
  { id: 'house', name: 'Calder Row House', origin: 'Brazil & Colombia', process: 'Blend', roast: 'Medium–dark', price: 9.5, notes: ['Chocolate', 'Malt', 'Toast'] },
  { id: 'decaf', name: 'Sugarcane Decaf', origin: 'Colombia', process: 'Sugarcane decaf', roast: 'Medium', price: 10.5, notes: ['Almond', 'Brown sugar', 'Rum'] },
]

// What you can do here, in the shop's own words.
export const SERVICES = [
  ['Sit in', '24 seats by the roaster. Wi-Fi, plugs at the long table, laptops welcome until 11.'],
  ['Beans to take home', 'Roasted here every Tuesday. Order online and collect, or ask at the bar.'],
  ['Wholesale', 'Beans, training and a grinder on loan for cafés and offices in Leeds.'],
  ['Saturday brew class', 'Ninety minutes at the bar on pour-over and grind size. Six people, £25.'],
]

export const DRINKS = [
  ['Espresso', 'A double, always', 2.6],
  ['Cortado', 'Equal milk and coffee', 3.2],
  ['Flat white', 'Our house blend', 3.4],
  ['Filter of the day', 'Ask what is on the bar', 3.3],
  ['Iced filter', 'Brewed straight onto ice', 3.6],
  ['Hot chocolate', '70% from a Leeds maker', 3.5],
]

export const SHOP = {
  name: 'Fennick Coffee',
  street: '14 Calder Row, Leeds',
  phone: '0113 496 0142',
  email: 'hello@fennick.example',
  nearby: 'Six minutes’ walk from Leeds station. Step-free, and dogs are welcome.',
  // Day 0 is Sunday. Hours in UK time.
  hours: [[8, 16], [7, 18], [7, 18], [7, 18], [7, 18], [7, 18], [8, 16]],
}
