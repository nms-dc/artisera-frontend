'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { keyframes } from '@emotion/react';

const floatA = keyframes`
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(50px, -60px) scale(1.15); }
`;
const floatB = keyframes`
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-70px, 50px) scale(1.2); }
`;
const grow = keyframes`
  0%, 100% { transform: scaleY(0.35); }
  50% { transform: scaleY(1); }
`;
const gridMove = keyframes`
  from { background-position: 0 0; }
  to { background-position: 48px 48px; }
`;
const bob = keyframes`
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
`;

const BARS = [45, 70, 55, 85, 65, 95, 75];

const glass = {
  bgcolor: 'rgba(255,255,255,0.08)',
  backdropFilter: 'blur(14px)',
  border: '1px solid rgba(255,255,255,0.16)',
  borderRadius: 3,
  color: '#fff',
};

export default function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <Box
      sx={{
        position: 'relative',
        overflow: 'hidden',
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg,#0A2342 0%,#123A6F 100%)',
        '@media (prefers-reduced-motion: reduce)': { '& *': { animation: 'none !important' } },
      }}
    >
      {/* animated grid */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          animation: `${gridMove} 6s linear infinite`,
        }}
      />
      {/* glowing orbs */}
      <Box sx={{ position: 'absolute', top: '-10%', left: '-5%', width: 420, height: 420, borderRadius: '50%', bgcolor: '#1A6BFF', opacity: 0.35, filter: 'blur(90px)', animation: `${floatA} 14s ease-in-out infinite` }} />
      <Box sx={{ position: 'absolute', bottom: '-15%', right: '5%', width: 480, height: 480, borderRadius: '50%', bgcolor: '#00C2A8', opacity: 0.25, filter: 'blur(100px)', animation: `${floatB} 18s ease-in-out infinite` }} />
      <Box sx={{ position: 'absolute', top: '40%', left: '35%', width: 300, height: 300, borderRadius: '50%', bgcolor: '#7A5CFF', opacity: 0.25, filter: 'blur(90px)', animation: `${floatA} 20s ease-in-out infinite reverse` }} />

      {/* left: brand + animated dashboard preview (desktop only) */}
      <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', justifyContent: 'center', flex: 1, px: 10, zIndex: 1, color: '#fff' }}>
        <Typography variant="h3" sx={{ fontWeight: 700, lineHeight: 1.15, mb: 1.5 }}>
          Manage clients.
          <br />
          Close deals. Stay ahead.
        </Typography>
        <Typography sx={{ opacity: 0.75, mb: 5, maxWidth: 440 }}>
          One place for your pipeline, projects and customer conversations.
        </Typography>

        <Box sx={{ display: 'flex', gap: 3, alignItems: 'flex-end' }}>
          <Box sx={{ ...glass, p: 3, width: 300, animation: `${bob} 6s ease-in-out infinite` }}>
            <Typography variant="caption" sx={{ opacity: 0.7 }}>
              Pipeline
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 110, mt: 1.5 }}>
              {BARS.map((h, i) => (
                <Box
                  key={i}
                  sx={{
                    flex: 1,
                    height: `${h}%`,
                    borderRadius: 1,
                    background: 'linear-gradient(180deg,#5B9BFF,#1A6BFF)',
                    transformOrigin: 'bottom',
                    animation: `${grow} 3.2s ease-in-out ${i * 0.25}s infinite`,
                  }}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ ...glass, px: 2.5, py: 1.5, animation: `${bob} 5s ease-in-out 0.5s infinite` }}>
              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                Active clients
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                128
              </Typography>
            </Box>
            <Box sx={{ ...glass, px: 2.5, py: 1.5, animation: `${bob} 7s ease-in-out 1s infinite` }}>
              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                Deals won
              </Typography>
              <Typography variant="h5" sx={{ fontWeight: 700 }}>
                +24%
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* right: form */}
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: { xs: 1, md: '0 0 560px' }, zIndex: 1, py: 4 }}>
        <React.Suspense fallback={<CircularProgress />}>{children}</React.Suspense>
      </Box>
    </Box>
  );
}