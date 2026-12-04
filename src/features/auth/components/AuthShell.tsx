'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import { keyframes } from '@emotion/react';

const floatA = keyframes`
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(50px, -60px) scale(1.15); }
`;
const floatB = keyframes`
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-70px, 50px) scale(1.2); }
`;
const bob = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
`;
const pulse = keyframes`
  0%, 100% { opacity: 0.2; }
  50% { opacity: 1; }
`;

/* ---------- isometric helpers ---------- */
const CX = 260;
const CY = 300;
const iso = (x: number, y: number, z: number) =>
  `${(CX + (x - y) * 0.866).toFixed(1)},${(CY + (x + y) * 0.5 - z).toFixed(1)}`;
const pts = (...p: Array<[number, number, number]>) => p.map(([x, y, z]) => iso(x, y, z)).join(' ');

type Palette = { top: string; left: string; right: string };
const BLUE: Palette = { top: '#7DB8FF', left: '#2F7BFF', right: '#1B55D6' };
const NAVY: Palette = { top: '#3E6FD8', left: '#1E4FB8', right: '#123A8A' };
const LIGHT: Palette = { top: '#F2F8FF', left: '#C9DFFF', right: '#A8C8F5' };
const TEAL: Palette = { top: '#8BE8D8', left: '#19B5A0', right: '#0E8C7E' };
const WHITE: Palette = { top: '#FFFFFF', left: '#DCEAFF', right: '#BCD3F5' };

function Cube({ x, y, w, d, h, z = 0, c }: { x: number; y: number; w: number; d: number; h: number; z?: number; c: Palette }) {
  const z1 = z + h;
  return (
    <g>
      <polygon points={pts([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z1], [x, y + d, z1])} fill={c.left} />
      <polygon points={pts([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z1], [x + w, y, z1])} fill={c.right} />
      <polygon points={pts([x, y, z1], [x + w, y, z1], [x + w, y + d, z1], [x, y + d, z1])} fill={c.top} />
    </g>
  );
}

function Illustration() {
  return (
    <Box
      component="svg"
      viewBox="0 0 520 450"
      sx={{
        width: '100%',
        maxWidth: 520,
        height: 'auto',
        '& .f1': { animation: `${bob} 6s ease-in-out infinite` },
        '& .f2': { animation: `${bob} 7s ease-in-out 1s infinite` },
        '& .f3': { animation: `${bob} 5s ease-in-out 0.5s infinite` },
        '& .spark': { animation: `${pulse} 3s ease-in-out infinite` },
      }}
    >
      {/* ground glow */}
      <ellipse cx={260} cy={340} rx={235} ry={105} fill="#7DB8FF" opacity={0.25} />

      {/* base slab */}
      <Cube x={-120} y={-120} w={240} d={240} h={14} c={LIGHT} />

      {/* towers, drawn back to front */}
      <Cube x={-100} y={-100} w={60} d={60} h={170} z={14} c={BLUE} />
      <Cube x={20} y={-100} w={60} d={60} h={110} z={14} c={NAVY} />
      <Cube x={-100} y={20} w={60} d={60} h={80} z={14} c={TEAL} />
      <Cube x={-30} y={-30} w={70} d={70} h={130} z={14} c={BLUE} />
      <Cube x={30} y={40} w={60} d={60} h={60} z={14} c={WHITE} />

      {/* floating chart tile */}
      <g className="f1">
        <Cube x={35} y={45} w={50} d={50} h={6} z={125} c={WHITE} />
        <Cube x={40} y={50} w={10} d={10} h={16} z={131} c={BLUE} />
        <Cube x={55} y={50} w={10} d={10} h={30} z={131} c={BLUE} />
        <Cube x={70} y={50} w={10} d={10} h={44} z={131} c={TEAL} />
      </g>

      {/* floating cubes */}
      <g className="f2">
        <Cube x={-130} y={-20} w={26} d={26} h={26} z={150} c={TEAL} />
      </g>
      <g className="f3">
        <Cube x={130} y={-110} w={22} d={22} h={22} z={150} c={NAVY} />
      </g>

      {/* sparkles */}
      <circle className="spark" cx={60} cy={60} r={3} fill="#fff" />
      <circle className="spark" cx={470} cy={90} r={3} fill="#fff" style={{ animationDelay: '1s' }} />
      <circle className="spark" cx={90} cy={350} r={3} fill="#fff" style={{ animationDelay: '2s' }} />
      <circle className="spark" cx={450} cy={320} r={3} fill="#fff" style={{ animationDelay: '0.5s' }} />
    </Box>
  );
}

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
        background: 'linear-gradient(135deg,#0B3A8F 0%,#1A6BFF 55%,#19B5E8 100%)',
        '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none !important' } },
      }}
    >
      {/* background orbs */}
      <Box sx={{ position: 'absolute', top: '-10%', left: '-5%', width: 420, height: 420, borderRadius: '50%', bgcolor: '#7A5CFF', opacity: 0.35, filter: 'blur(90px)', animation: `${floatA} 14s ease-in-out infinite` }} />
      <Box sx={{ position: 'absolute', bottom: '-15%', right: '0%', width: 480, height: 480, borderRadius: '50%', bgcolor: '#00E0C0', opacity: 0.3, filter: 'blur(100px)', animation: `${floatB} 18s ease-in-out infinite` }} />

      {/* card */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'row-reverse',
          width: '100%',
          maxWidth: 1040,
          minHeight: 580,
          bgcolor: '#fff',
          borderRadius: 4,
          overflow: 'hidden',
          boxShadow: '0 30px 80px rgba(5,20,60,0.45)',
        }}
      >
        {/* right: form */}
        <Box
          sx={{
            flex: { xs: 1, md: '0 0 460px' },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            p: { xs: 3, md: 6 },
            '& .MuiPaper-root': { boxShadow: 'none', bgcolor: 'transparent', p: 0, width: '100%', maxWidth: 360 },
          }}
        >
          <React.Suspense fallback={<CircularProgress />}>{children}</React.Suspense>
        </Box>

        {/* left: illustration */}
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            p: 4,
            background: 'linear-gradient(160deg,#E6F1FF 0%,#B9D8FF 100%)',
          }}
        >
          <Illustration />
        </Box>
      </Box>
    </Box>
  );
}