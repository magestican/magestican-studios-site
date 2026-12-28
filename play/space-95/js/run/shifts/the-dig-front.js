




const line = (g, [x, y, bx, by, u, v], w) => {
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(bx, by, u, v);
  g.stroke();
};

const round = (g, x, y, r, tall = r) => {
  g.beginPath();
  g.ellipse(x, y, r, tall, 0, 0, 7);
  g.fill();
};

const cut = (g, pts) => {
  g.beginPath();
  for (const [x, y] of pts) g.lineTo(x, y);
  g.fill();
};

const through = (g, draw) => {
  g.globalCompositeOperation = 'destination-out';
  draw();
  g.globalCompositeOperation = 'source-over';
};


export const digFront = [
  {
    place: 'roots',
    edge: 'top',
    draw: (g) => {
      
      cut(g, [
        [4, 72],
        [13, 44],
        [15, 24],
        [10, 6],
        [22, 22],
        [27, 40],
        [40, 72],
      ]);
      cut(g, [
        [38, 72],
        [46, 50],
        [44, 30],
        [54, 48],
        [60, 72],
      ]);
    },
  },
  {
    place: 'soft',
    edge: 'top',
    draw: (g) => {
      
      g.lineWidth = 15;
      g.beginPath();
      g.moveTo(10, 72);
      g.bezierCurveTo(8, 0, 54, 0, 52, 72);
      g.stroke();
    },
  },
  {
    place: 'change',
    edge: 'low',
    draw: (g) => {
      round(g, 30, 46, 29);
      through(g, () => {
        for (const [x, y] of [
          [23, 36],
          [37, 36],
          [23, 49],
          [37, 49],
        ])
          round(g, x, y, 4);
      });
    },
  },
  {
    place: 'marbles',
    edge: 'top',
    draw: (g) => {
      round(g, 28, 40, 27);
      round(g, 58, 54, 10);
      through(g, () => line(g, [9, 40, 10, 24, 22, 18], 2.4));
    },
  },
  {
    place: 'seam',
    edge: 'top',
    draw: (g) => {
      cut(g, [
        [4, 70],
        [12, 26],
        [22, 70],
      ]);
      cut(g, [
        [16, 70],
        [31, 6],
        [40, 70],
      ]);
      cut(g, [
        [38, 70],
        [54, 36],
        [60, 70],
      ]);
    },
  },
  {
    place: 'tea',
    edge: 'low',
    draw: (g) => {
      
      cut(g, [
        [6, 70],
        [11, 16],
        [18, 9],
        [32, 9],
        [39, 16],
        [44, 70],
      ]);
      cut(g, [
        [44, 70],
        [47, 40],
        [61, 40],
        [64, 70],
      ]);
      through(g, () => {
        for (const x of [19, 31]) round(g, x, 28, 3);
      });
    },
  },
  {
    place: 'shafts',
    edge: 'top',
    draw: (g) => {
      cut(g, [
        [8, 70],
        [24, 5],
        [42, 70],
      ]);
      cut(g, [
        [40, 70],
        [50, 32],
        [62, 70],
      ]);
    },
  },
  {
    place: 'foreman',
    edge: 'top',
    draw: (g) => {
      
      cut(g, [
        [-6, 72],
        [-6, 54],
        [70, 50],
        [70, 72],
      ]);
      line(g, [33, 52, 33, 44, 33, 36], 2.4);
      cut(g, [
        [27, 37],
        [39, 37],
        [46, 26],
        [20, 26],
      ]);
      round(g, 33, 20, 9);
    },
  },
];
