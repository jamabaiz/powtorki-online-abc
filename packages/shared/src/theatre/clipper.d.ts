declare module 'clipper-lib' {
  interface P { X: number; Y: number }
  const lib: {
    Clipper: new () => { AddPaths(p: P[][], type: number, closed: boolean): void; AddPath(p: P[], type: number, closed: boolean): void; Execute(op: number, out: object, a: number, b: number): boolean };
    ClipperOffset: new (miterLimit: number, arcTolerance: number) => { AddPath(p: P[], join: number, end: number): void; Execute(out: object, delta: number): void };
    JoinType: { jtRound: number };
    EndType: { etOpenButt: number };
    ClipType: { ctIntersection: number };
    PolyType: { ptSubject: number; ptClip: number };
    PolyFillType: { pftNonZero: number };
    PolyTree: new () => object;
    JS: { PolyTreeToExPolygons(t: object): { outer: P[]; holes: P[][] }[] };
  };
  export default lib;
}
