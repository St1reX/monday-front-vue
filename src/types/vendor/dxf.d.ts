declare module 'dxf' {
  export class Helper {
    constructor(contents: string)
    toPolylines(): {
      bbox: { min: { x: number; y: number }; max: { x: number; y: number } }
      polylines: { vertices: [number, number][] }[]
    }
  }
}
