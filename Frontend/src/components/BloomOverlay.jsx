export function BloomOverlay({ label = 'You’re safe here' }) {
  const petals = [];
  for (let i = 0; i < 8; i += 1) {
    petals.push({
      key: 'outer-' + i,
      rx: 20,
      ry: 46,
      cy: 54,
      fill: '#E28EAE',
      rotate: (i * 360) / 8,
      delay: i * 0.05,
    });
  }
  for (let i = 0; i < 8; i += 1) {
    petals.push({
      key: 'inner-' + i,
      rx: 14,
      ry: 32,
      cy: 68,
      fill: '#F5B8D0',
      rotate: (i * 360) / 8 + 22.5,
      delay: 0.35 + i * 0.04,
    });
  }

  return (
    <div className="bloom-overlay play" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <g className="whole">
          {petals.map((petal) => (
            <ellipse
              key={petal.key}
              className="petal"
              cx="100"
              cy={petal.cy}
              rx={petal.rx}
              ry={petal.ry}
              fill={petal.fill}
              style={{ '--r': petal.rotate + 'deg', '--d': petal.delay + 's' }}
            />
          ))}
          <circle className="core" cx="100" cy="100" r="15" fill="#F4D58D" />
        </g>
      </svg>
      <p>{label}</p>
    </div>
  );
}
