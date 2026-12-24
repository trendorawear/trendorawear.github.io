/** Everything the runway needs. Edit names, prices and sizes here. */
export type Item = {
  name: string
  kind: string
  price: number
  sizes: string[]
  /** Where the garment sits on the cut-out, as a fraction of its width and height. */
  focus: [number, number]
  /** How far the camera pushes in on it. */
  zoom: number
}
export type Look = {
  id: string
  name: string
  word: string
  /** Pixel size of the cut-out (public/media/look-<id>.webp). */
  size: [number, number]
  /** Height at the front of the line, relative to the stage height. */
  h: number
  bg: string
  ink: string
  items: Item[]
}

export const PRICE = 139.95 // the only price in the Figma file
const TOP = ['S', 'M', 'L', 'XL']
const WAIST = ['28', '30', '32', '34']
const ONE = ['One size']
const item = (name: string, kind: string, sizes: string[], fx: number, fy: number, zoom: number): Item => ({
  name, kind, sizes, zoom, price: PRICE, focus: [fx, fy],
})

export const LOOKS: Look[] = [
  { id: 'hoodie', name: 'Loud Orange', word: 'TRENDORA', size: [920, 1441], h: 0.94, bg: '#ffffff', ink: '#2aa88b', items: [
    item('Orange Pullover Hoodie', 'Hoodies', TOP, 0.5, 0.66, 1.5),
    item('Amber Round Glasses', 'Accessories', ONE, 0.67, 0.18, 2.3),
    item('Washed Denim', 'Bottoms', WAIST, 0.6, 0.95, 2) ] },
  { id: 'camo', name: 'Off Duty', word: 'OFF-DUTY', size: [1454, 2500], h: 1.3, bg: '#f3dfd3', ink: '#fb8e00', items: [
    item('Cropped Camo Tee', 'Tops', TOP, 0.43, 0.43, 1.7),
    item('Studded Biker Jacket', 'Outerwear', TOP, 0.82, 0.42, 2),
    item('Ripped Denim Shorts', 'Bottoms', WAIST, 0.43, 0.73, 1.7) ] },
  { id: 'track', name: 'Red Line', word: 'REDLINE', size: [506, 1078], h: 1.24, bg: '#f7d9d2', ink: '#d3202f', items: [
    item('Red Zip Jacket', 'Outerwear', TOP, 0.27, 0.42, 1.7),
    item('Black Roll Neck', 'Tops', TOP, 0.48, 0.32, 2.1),
    item('Rib Knit Beanie', 'Accessories', ONE, 0.43, 0.08, 2.4) ] },
  { id: 'fleece', name: 'Seriously Soft', word: 'SOFTWEAR', size: [706, 1123], h: 1, bg: '#ffe9c4', ink: '#fb8e00', items: [
    item('Cream Fleece Half Zip', 'Tops', TOP, 0.48, 0.56, 1.5),
    item('Flat Top Shades', 'Accessories', ONE, 0.58, 0.14, 2.5),
    item('Faded Black Jeans', 'Bottoms', WAIST, 0.5, 0.94, 2) ] },
  { id: 'leather', name: 'Hard Wear', word: 'HARDWEAR', size: [529, 1130], h: 1.24, bg: '#c9cccb', ink: '#ffffff', items: [
    item('Black Biker Jacket', 'Outerwear', TOP, 0.29, 0.42, 1.7),
    item('Clean White Tee', 'Tops', TOP, 0.59, 0.4, 2.2),
    item('Charcoal Jeans', 'Bottoms', WAIST, 0.57, 0.86, 1.8) ] },
  { id: 'scarlet', name: 'Set Trends', word: 'SCARLET', size: [716, 1462], h: 1.2, bg: '#d5ece5', ink: '#2aa88b', items: [
    item('Scarlet Roll Neck', 'Tops', TOP, 0.47, 0.36, 1.7),
    item('Red Baker Cap', 'Accessories', ONE, 0.5, 0.07, 2.4),
    item('Wide Leg Trousers', 'Bottoms', WAIST, 0.55, 0.76, 1.6) ] },
  { id: 'puffer', name: 'Noise Control', word: 'INFLATED', size: [666, 1108], h: 0.86, bg: '#ffd9b0', ink: '#fb8e00', items: [
    item('Mint Puffer Coat', 'Outerwear', TOP, 0.62, 0.52, 1.7),
    item('Leather Beret', 'Accessories', ONE, 0.73, 0.07, 2.6),
    item('Floral Sole Shoes', 'Shoes', ['37', '38', '39', '40', '41'], 0.85, 0.9, 2.4) ] },
]
export const COUNT = LOOKS.length
export const money = (n: number) => '$' + n.toFixed(2)
export const media = (f: string) => `./media/${f}`

/** Any section can send the visitor to a look on the runway. */
export const showLook = (id: string, shop = false) =>
  window.dispatchEvent(new CustomEvent('trendora:look', { detail: { id, shop } }))
