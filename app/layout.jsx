export const metadata = { title: 'FatCat PM — Owner Portal' };

const brokerBarStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 10,
  padding: '10px 24px',
  background: '#0a0a0c',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#0a0a0c', color: '#f4f1ea', fontFamily: 'Inter, system-ui, sans-serif' }}>
        <div
          className="no-print"
          style={{ ...brokerBarStyle, borderBottom: '1px solid #26262e' }}
        >
          <span style={{ fontSize: 12, letterSpacing: '.06em', color: '#8e8a7d' }}>Fat Cat Property Management — launching soon</span>
        </div>
        {children}
        <footer
          className="no-print"
          style={{ ...brokerBarStyle, borderTop: '1px solid #26262e' }}
        >
          <span style={{ fontSize: 11, color: '#8e8a7d' }}>Fat Cat Property Management — launching soon</span>
        </footer>
      </body>
    </html>
  );
}
