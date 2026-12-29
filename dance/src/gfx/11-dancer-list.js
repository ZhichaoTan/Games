/* Who dances. parts = usual colours (tips = second hair colour); the pictures and shapes are in assets/dancer-<id>.* , made by dev/dancer/looks.py.
   fits = other outfits of a dancer: { id, name: { zh, en }, cost, parts: { colours that differ } }, files assets/dancer-<id>-<fit>.* , picture assets/ui-fit-<id>-<fit>.webp */
DN.DANCERS = [
  { id: 'nova', name: { zh: '绯夜', en: 'Nova' }, sex: 'f', col: '#ff2f7d', parts: { hair: '#e0304c', tips: '#ff7f8f', top: '#2b2838', bottom: '#2a2636', shoes: '#26222f', eyes: '#ff5a6a', skinTone: '#fff8fa' } },
  { id: 'kai', name: { zh: '凯风', en: 'Kai' }, sex: 'm', col: '#c8ff2e', parts: { hair: '#2c3154', tips: '#3a7cff', top: '#f4f3fb', bottom: '#23202f', shoes: '#f4f3fb', eyes: '#4a9dff', skinTone: '#ffffff' } },
  { id: 'mika', name: { zh: '米柚', en: 'Mika' }, sex: 'f', col: '#ff6fb5', parts: { hair: '#ffacd0', tips: '#a6e2ff', top: '#ff8cc0', bottom: '#fff5fb', shoes: '#ffffff', eyes: '#ff5fa8', skinTone: '#fff8fa' } },
  { id: 'ren', name: { zh: '星辞', en: 'Ren' }, sex: 'm', col: '#ffc94a', parts: { hair: '#dcd7ee', tips: '#8f7bd8', top: '#f6f4fd', bottom: '#1f1c30', shoes: '#1b1828', eyes: '#8f7bff', skinTone: '#ffffff' } },
  { id: 'luna', name: { zh: '月澪', en: 'Luna' }, sex: 'f', col: '#38e8ff', parts: { hair: '#262a52', tips: '#7f8cff', top: '#2a2f5c', bottom: '#f1f0fa', shoes: '#4a3a44', eyes: '#5fd8ff', skinTone: '#fff8fa' } },
  { id: 'coco', name: { zh: '橙蜜', en: 'Coco' }, sex: 'f', col: '#ffd23f', parts: { hair: '#ffdf9a', tips: '#ffb08a', top: '#ffd34a', bottom: '#8db4ea', shoes: '#fffaf2', eyes: '#3fc7c0', skinTone: '#fff8fa' } }
];
/* the usual colours of a dancer in an outfit */
DN.partsOf = (id, fit) => { const d = DN.DANCERS.find(d => d.id === id) || {}, f = fit && (d.fits || []).find(f => f.id === fit); return Object.assign({}, d.parts, f && f.parts); };
