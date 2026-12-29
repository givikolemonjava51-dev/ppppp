// Smooth wheel scrolling on desktop. Everything else that moves is CSS. With reduced motion this file does nothing.
import Lenis from 'lenis';
if (matchMedia('(prefers-reduced-motion:no-preference) and (min-width:861px) and (pointer:fine)').matches) new Lenis({ autoRaf: true, lerp: .14, anchors: { offset: -92 } });
