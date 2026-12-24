






export const toStage = (box, x, y) => ({ x: x - box.left, y: y - box.top });

export const boxOnStage = (box, b) => ({ ...toStage(box, b.left, b.top), width: b.width, height: b.height });



export function flight(from, to) {
  const at = (p, turn) => `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -50%) ${turn}`, easing = 'ease-in-out';
  return [
    { offset: 0, opacity: 0, transform: at(from, 'rotate(-24deg)'), easing },
    { offset: 0.15, opacity: 0.9, transform: at(from, 'rotate(-24deg)'), easing },
    { offset: 0.65, opacity: 0.9, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 0.8, opacity: 0.9, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 0.95, opacity: 0, transform: at(to, 'rotate(-10deg)'), easing },
    { offset: 1, opacity: 0, transform: at(to, 'rotate(-10deg)') },
  ];
}
