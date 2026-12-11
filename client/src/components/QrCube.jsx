// A pure CSS 3D rotating cube with QR-like patterns. No images, so it loads instantly.
const SIZE = 9;
const FACES = ["f1", "f2", "f3", "f4", "f5", "f6"];

const isFinder = (r, c) =>
  (r < 3 && c < 3) || (r < 3 && c >= SIZE - 3) || (r >= SIZE - 3 && c < 3);

const buildCells = (seed) => {
  let s = seed;
  const cells = [];
  for (let r = 0; r < SIZE; r += 1) {
    for (let c = 0; c < SIZE; c += 1) {
      s = (s * 9301 + 49297) % 233280;
      cells.push(isFinder(r, c) || s / 233280 > 0.55);
    }
  }
  return cells;
};

export default function QrCube() {
  return (
    <div className="cube-scene" aria-hidden="true">
      <div className="cube">
        {FACES.map((face, i) => (
          <div key={face} className={`cube-face ${face}`}>
            {buildCells(i * 17 + 5).map((on, idx) => (
              <span key={idx} className={on ? "on" : ""} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}