// Renders Font Awesome 6 solid icons to PNG: node icons.js
const fs = require('fs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa6');
const names = [
  'FaArrowRight',
  'FaComments',
  'FaBolt',
  'FaLandmark',
  'FaListCheck',
  'FaPlug',
  'FaUserTie',
  'FaUserSecret',
  'FaRobot',
  'FaKey',
  'FaDatabase',
  'FaFileLines',
  'FaPaperPlane',
  'FaServer',
  'FaCodeBranch',
  'FaIdBadge',
  'FaFilter',
  'FaCheck',
  'FaMinus',
  'FaDoorClosed',
  'FaLock',
  'FaMagnifyingGlass',
  'FaCubes',
  'FaTags',
  'FaGavel',
  'FaUserCheck',
  'FaClipboardList',
  'FaCrosshairs',
  'FaCoins',
  'FaRotateLeft',
  'FaChartLine',
  'FaFlask',
  'FaEye',
  'FaShieldHalved',
  'FaStopwatch',
  'FaAngleRight',
  'FaPuzzlePiece',
  'FaCircleCheck',
  'FaScaleBalanced',
  'FaLayerGroup',
  'FaComment',
  'FaGaugeHigh',
  'FaXmark',
  'FaTriangleExclamation',
  'FaArrowsRotate',
  'FaUsers',
];
const colors = {
  white: 'FFFFFF',
  blue: '2DD4BF',
  green: '2DD4BF',
  grey: '9DB4BC',
  amber: 'F2784B',
  gold: 'F5B547',
  ink: '05211E',
};
fs.mkdirSync('icons-teal', { recursive: true });
const missing = names.filter((n) => !fa[n]);
if (missing.length) {
  console.error('missing', missing.join(' '));
  process.exit(1);
}
(async () => {
  for (const name of names)
    for (const [label, hex] of Object.entries(colors)) {
      const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: `#${hex}`, size: 256 }));
      await sharp(Buffer.from(svg))
        .resize(256, 256, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(`icons-teal/${name}-${label}.png`);
    }
  console.log('icons-teal', names.length * Object.keys(colors).length);
})();
