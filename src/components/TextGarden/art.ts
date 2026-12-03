// Decodes src/art/art.json into flat typed arrays and lays pieces out in a shared box.
import art from '../../art/art.json';

export const TONE = { stem: 0, leaf: 1, petal: 2, center: 3 } as const;

export interface Piece {
    id: string;
    cols: number;
    rows: number;
    braille: boolean;
    n: number;
    col: Uint16Array;
    row: Uint16Array;
    code: Uint16Array; // braille bits (0–255) or char code
    order: Float32Array; // 0–1
    tone: Uint8Array;
}

type RawPiece = { id: string; cols: number; rows: number; braille: boolean; g: number[] };

export function loadPiece(id: 'flourish' | 'vine' | 'lily' | 'lily-sm'): Piece {
    const p = (art as Record<string, RawPiece>)[id];
    const n = p.g.length / 5;
    const piece: Piece = {
        id, cols: p.cols, rows: p.rows, braille: p.braille, n,
        col: new Uint16Array(n), row: new Uint16Array(n), code: new Uint16Array(n),
        order: new Float32Array(n), tone: new Uint8Array(n),
    };
    for (let i = 0; i < n; i++) {
        piece.col[i] = p.g[i * 5];
        piece.row[i] = p.g[i * 5 + 1];
        piece.code[i] = p.g[i * 5 + 2];
        piece.order[i] = p.g[i * 5 + 3] / 1000;
        piece.tone[i] = p.g[i * 5 + 4];
    }
    return piece;
}

/** Shared cell grid: every frame uses the same cell size, bottom-aligned and centred. */
export interface Layout { W: number; H: number; cw: number; ch: number }

export function makeLayout(W: number, H: number, maxCols: number, maxRows: number): Layout {
    const cw = Math.min(W / maxCols, H / (maxRows * 2));
    return { W, H, cw, ch: cw * 2 };
}

/** Pixel centres for every glyph of a piece. */
export function positions(p: Piece, L: Layout) {
    const ox = (L.W - p.cols * L.cw) / 2;
    const oy = L.H - p.rows * L.ch;
    const x = new Float32Array(p.n), y = new Float32Array(p.n);
    for (let i = 0; i < p.n; i++) {
        x[i] = ox + (p.col[i] + 0.5) * L.cw;
        y[i] = oy + (p.row[i] + 0.5) * L.ch;
    }
    return { x, y };
}
