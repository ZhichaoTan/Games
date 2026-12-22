#!/usr/bin/env python3
"""Draws the two logos (all Chinese, all English) from the letters of Smiley Sans (SIL Open Font License) into src/app/03-logo.js.
   python dev/logo.py <SmileySans-Oblique.ttf>"""
import sys, json, os, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
F = TTFont(sys.argv[1]); G = F.getGlyphSet(); CM = F.getBestCmap(); UP = F['head'].unitsPerEm
def glyph(ch, x, y, s, rot):
    """path of one letter with its left foot at (x, y), size s, turned by rot degrees; gives path, width"""
    g = G[CM[ord(ch)]]; k = s / UP; a = math.radians(rot); c, d = math.cos(a) * k, math.sin(a) * k; p = SVGPathPen(G, lambda v: ('%.1f' % v).rstrip('0').rstrip('.')); g.draw(TransformPen(p, (c, d, d, -c, x, y))); return p.getCommands(), g.width * k
def word(L, x=20):
    """L = [(letter, size, up, turn, gap)]"""
    P = []
    for ch, s, up, rot, gap in L:
        p, w = glyph(ch, x, 150 - up, s, rot); P.append(p); x += w + gap
    return P, x
def svg(P, w, h, extra_back='', extra=''):
    d = ''.join(P); ink, red, red2 = '#3a2618', '#e2472f', '#a82817'
    return (f'<svg viewBox="0 0 {w:.0f} {h:.0f}" aria-hidden="true"><defs><linearGradient id="lgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf4"/><stop offset=".55" stop-color="#fff0c9"/><stop offset="1" stop-color="#ffd778"/></linearGradient><path id="lgP" d="{d}"/></defs>'
            f'<g stroke-linejoin="round" stroke-linecap="round">{extra_back}<use href="#lgP" y="7" fill="{ink}" stroke="{ink}" stroke-width="21"/><use href="#lgP" y="5" fill="{red2}" stroke="{red2}" stroke-width="11"/><use href="#lgP" fill="{red}" stroke="{red}" stroke-width="11"/><use href="#lgP" fill="url(#lgA)" stroke="#fff6dc" stroke-width="1.5"/>{extra}</g></svg>')
def tail(x, y, s=1.0, turn=0):
    """a bushy tail with a light tip"""
    body = 'M0 0C14 4 32 0 41-14C49-27 46-43 34-50C26-54 17-51 15-44C22-47 29-43 29-34C29-22 15-14-2-15Z'; tip = 'M34-50C26-54 17-51 15-44C22-47 29-43 29-34C33-38 38-44 34-50Z'
    return f'<g transform="translate({x} {y}) rotate({turn}) scale({s})"><path d="{body}" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="{body}" fill="#e98a2c"/><path d="M4-3C16-2 28-6 35-17C40-26 40-36 34-42" fill="none" stroke="#c96a17" stroke-width="3" opacity=".6"/><path d="{tip}" fill="#fff4dc"/></g>'
def ear(x, y, s, turn, inner='#f0a79a'):
    return f'<g transform="translate({x} {y}) rotate({turn}) scale({s})"><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#3a2618" stroke="#3a2618" stroke-width="12"/><path d="M-15 8C-14-12-6-27 1-31C9-26 16-10 16 8Z" fill="#e98a2c"/><path d="M-7 8C-7-6-3-15 1-19C6-15 9-5 9 8Z" fill="{inner}"/></g>'
def paw(x, y, s, turn, c): return f'<g transform="translate({x} {y}) rotate({turn}) scale({s}) translate(-12 -12)" fill="{c}"><ellipse cx="6" cy="10.600" rx="2.200" ry="2.900" transform="rotate(-24 6 10.600)"/><ellipse cx="10" cy="6.400" rx="2.200" ry="3" transform="rotate(-7 10 6.400)"/><ellipse cx="14.600" cy="6.600" rx="2.200" ry="3" transform="rotate(10 14.600 6.600)"/><ellipse cx="18.300" cy="11" rx="2.100" ry="2.800" transform="rotate(26 18.300 11)"/><path d="M12.100 11.300c2.900 0 5.500 3.200 5.500 5.700 0 2-1.500 2.900-3 2.700-1-.1-1.600-.5-2.600-.5s-1.600.4-2.600.5c-1.500.2-2.900-.8-2.900-2.700 0-2.500 2.700-5.700 5.600-5.700z"/></g>'
zh, wz = word([('撒', 112, 0, -7, -3), ('欢', 104, 9, 4, -4), ('快', 118, 5, -4, -3), ('跑', 128, 0, 3, 0)])
en, we = word([('T', 118, 0, -7, -8), ('i', 104, 4, 3, -3), ('l', 112, 6, -3, -3), ('t', 106, 3, 4, -3), ('y', 104, 6, -3, 14), ('T', 124, 2, 3, -10), ('a', 104, 0, -3, -2), ('i', 104, 3, 4, -3), ('l', 112, 2, -2, -2), ('s', 112, 0, 4, 0)])
Z = svg(zh, wz + 42, 190, ear(40, 48, 1.0, -24) + ear(82, 41, 1.0, 6) + tail(wz - 6, 150, 1.05, 0)); E = svg(en, we + 44, 190, ear(43, 47, .95, -24) + ear(83, 42, .95, 8) + tail(we - 12, 140, 1.0, 0))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'app', '03-logo.js'), 'w').write("/* The two logos, drawn by dev/logo.py from the letters of Smiley Sans (SIL Open Font License). */\nTT.LOGO = { zh: '" + Z.replace("'", "\\'") + "', en: '" + E.replace("'", "\\'") + "' }; TT.logo = zh => TT.LOGO[zh ? 'zh' : 'en'];\n"); print(len(Z), len(E))
open('/home/claude/work/shots/logo.html', 'w').write('<body style="margin:0;background:linear-gradient(#8fd0f0,#7db65a);width:760px"><div style="width:360px;display:inline-block">' + Z + '</div><div style="width:360px;display:inline-block">' + E.replace('lgA', 'lgB').replace('lgP', 'lgQ') + '</div></body>')
