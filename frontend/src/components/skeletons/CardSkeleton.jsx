export default function CardSkeleton({ height = 120 }) {
  return (
    <div
      className="glass-card"
      aria-label="Loading"
      style={{
        padding: '20px',
        height,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        justifyContent: 'center',
        background: 'rgba(255,255,255,0.75)',
      }}
    >
      <div style={{ height: 14, width: '40%', background: '#e5e7eb', borderRadius: 8 }} />
      <div style={{ height: 22, width: '65%', background: '#e5e7eb', borderRadius: 8 }} />
      <div style={{ height: 14, width: '55%', background: '#e5e7eb', borderRadius: 8 }} />
    </div>
  );
}

