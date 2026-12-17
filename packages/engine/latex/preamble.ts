// The preamble: the class and its options, the packages loaded and what the
// preamble sets (lengths, counters, theorems, colors, \lstset, title data,
// \pagestyle), read line by line. A line not modeled throws Unsupported. The
// body comes back with each theorem environment as \begin{LXtheorem}{name}.

import type { ClassOptionData, FontRef } from "../layout/classdata"
import { parseDimen, parseGlue, type GlueSpec, type Internal } from "../layout/dimen"
import { loadFont, QUAD, X_HEIGHT } from "../layout/font"
import { classData, CM_FONTS, documentClass, familyDefault, isKoma, withAmsMargins, withFonts, withKomaParsizes, withT1, type FontSetup } from "./classes"
import type { KomaTitle } from "./koma"
import { dataFont } from "./data"
import { fancyCommand, fancyDefaults, type FancyHdr } from "./fancyhdr"
import { memoirCommand, memoirLayout, type Memoir } from "./memoir"
import { scrCommand, scrDefaults, type ScrPage } from "./scrlayer"
import { geometry } from "./geometry"
import { lstDefineStyle, lstOptions, LST_DEFAULTS, type LstOptions } from "./listings"
import { times, setspaceCommand, setspaceOptions, stretchedSizes, withSetspace, type SetSpace } from "./setspace"
import { natbibOptions, natbibStyle, type NatStyle } from "./natbib"
import type { AlgorithmPackages } from "./algorithm"
import { titleformat, titlesecDefaults, titlespacing, type TitleFormats } from "./titlesec"
import { CAPTION_LISTS, captionDefaults, copyKeys, setCaptionKeys, type CaptionSetup } from "./captionsetup"
import type { CrefNameDef, CrefOptions } from "./cleveref"
import type { MathPackages } from "./paragraph"
import { Unsupported } from "./unsupported"
import { addGlue } from "./vlist"
import { printScaled } from "../layout/arith"
import { hyperDefaults, hyperOptions, type HyperOptions } from "./hyperref"
import { SI_DEFAULTS, siOptions, type SiOptions } from "./siunitx"
import { babelOptions, captions, isBabelLanguage, isSpanish, withBabel, type Babel, type CaptionAdds, type Captions } from "./babel"
import { markAccentHyphens } from "./spanish"
import { enumitemOptions, setlist, type Enumitem } from "./enumitem"
import { DCOLUMN_TYPE } from "./dcolumn"
import { citeOptions, type CiteOptions } from "./cite"
import { amsTopMatter, withAmsFootnotesep, type AmsTop } from "./amsart"

export type ThmStyle = "plain" | "definition" | "remark"
/** \newtheorem{name}…: its title and style, the counter it steps (null: starred) and the counter that one is within */
export interface TheoremDef { title: string; style: ThmStyle; counter: string | null; within: string | null; /** declared after cleveref loaded: its \@othm, \@xnthm or \@ynthm names the type after the title */ crefNamed?: boolean }

export interface Preamble {
  cls: string
  option: string
  /** the class's parameters, after fontenc, geometry and \setlength */
  k: ClassOptionData
  /** the class's \textwidth and \medskipamount as it loads (letter.cls reads them then) */
  classTextwidth: number
  medskipamount: number
  /** \lstset's options */
  lstBase: LstOptions
  usesListings: boolean
  /** url.sty (hyperref loads it too) */
  usesUrl: boolean
  /** array.sty's \newcolumntype{X}[n]{spec} definitions */
  columnTypes: Record<string, { n: number; spec: string }>
  /** multirow loaded: \multirow in tabular entries */
  usesMultirow: boolean
  /** tabularx loaded: its \tabularxcolumn (#1 the width), p{#1} unless \renewcommand'd */
  tabularx: { column: string } | null
  /** multicol loaded */
  multicol: boolean
  /** colortbl loaded (xcolor's [table] loads it) */
  colortbl: boolean
  /** longtable loaded: \LTchunksize (\setcounter{LTchunksize}{n}) */
  longtable: { chunksize: number } | null
  /** siunitx loaded: \num, \si, \SI… (it loads array and, at \begin{document}, color) */
  usesSiunitx: boolean
  /** its options: \usepackage[…]{siunitx}, then each \sisetup{…} */
  siOptions: SiOptions
  /** caption.sty: its \caption (caption3.sty's \caption@@make) */
  usesCaption: boolean
  /** subcaption.sty (which loads caption): subfigure, subtable and their captions */
  usesSubcaption: boolean
  /** caption.sty's options: package options and \captionsetup in the preamble (with caption.sty loaded) */
  caption: CaptionSetup | null
  usesXcolor: boolean
  /** tikz (which loads xcolor and graphicx): the libraries loaded and the preamble's \tikzset and \tikzstyle, in order */
  tikz: { libraries: string[]; sets: string[] } | null
  usesAmsthm: boolean
  amsmath: boolean
  /** amsfonts, amssymb, mathrsfs */
  mathPackages: MathPackages
  /** enumitem: its options and \setlist's keys */
  enumitem: Enumitem | null
  /** hyperref, with the dvips driver */
  hyper: boolean
  /** hyperref's options and \hypersetup's */
  hyperOpts: HyperOptions
  /** geometry loaded (its \\AtBeginDvi papersize under dvips), and whether landscape */
  geometry: { landscape: boolean } | null
  /** the graphics bundle's dvips.def loaded (graphicx, xcolor; siunitx loads color): its \\AtBeginDvi papersize */
  graphicsDriver: boolean
  /** graphicx loaded (tikz loads it too): \scalebox, \reflectbox and \resizebox */
  usesGraphicx: boolean
  /** hyperref's \@footnotetext, with its anchor (setspace's, loaded after it, takes its place) */
  hyperNotes: boolean
  /** nameref (hyperref loads it): \@currentlabelname set by headings, captions and theorems */
  nameref: boolean
  /** cleveref */
  cleveref: boolean
  /** cleveref's options, and \crefname and \Crefname in the preamble */
  crefOptions: CrefOptions
  crefNames: CrefNameDef[]
  /** titlesec: each level's format */
  titlesec: TitleFormats | null
  /** hyperref loaded after titlesec: its patches (\ttl@Hy@refstepcounter, \ttl@Hy@steplink) */
  titlesecHyperref: boolean
  /** \if@titlepage: report and book, unless notitlepage (\maketitle and the abstract on pages of their own) */
  titlepage: boolean
  /** \usepackage[T1]{fontenc} */
  t1: boolean
  /** \familydefault: the family \normalfont selects (its fonts stand where the roman's do in `k`) */
  familydefault: "rm" | "sf" | "tt"
  /** booktabs loaded (after fontenc's T1 or not): its em and ex are the font's then */
  booktabsFont: FontRef | null
  /** titlesec loaded: the em and ex of the font selected then, which its default spacing takes */
  titlesecUnits: { em: number; ex: number } | null
  thmDefs: Map<string, TheoremDef>
  /** \definecolor{name}{model}{spec} */
  colorDefs: [string, string, string][]
  pagestyle: string
  /** who defined \chaptermark and \sectionmark last: \ps@headings (book runs it when loaded; a later \pagestyle
   *  keeps them) or fancyhdr as it loads (\f@nch@initialise) */
  markDefs: "headings" | "fancyhdr" | null
  /** fancyhdr's fields and rules, when it is loaded */
  fancy: FancyHdr | null
  /** the memoir class: its chapter style and layout commands */
  memoir: Memoir | null
  /** scrlayer-scrpage's fields, when it is loaded */
  scrlayer: ScrPage | null
  title: { title?: string; author?: string; date?: string }
  /** KOMA-Script's \subject, \subtitle and \publishers */
  komaTitle: KomaTitle
  /** amsart's top matter (\title, \author, \address …), in the preamble or in the body before \maketitle */
  amsTop: AmsTop | null
  /** amsart: the \bibliographystyle before thebibliography is amsplain (\@biblabel{n}: n.) */
  amsplain: boolean
  /** letter's \signature, \address and \name */
  letterInfo: { signature?: string; address?: string; name?: string }
  /** \newcounter{name}[within], and the theorems' counters */
  newCounters: [string, string | null][]
  /** \renewcommand of a counter's \the<counter> (source.ts's \LXthe{counter}{body}): the body by counter */
  counterFormats: Map<string, string>
  /** \counterwithin and \numberwithin: equation, figure, table by the sectioning counter that resets them */
  counterWithin: Map<string, string>
  /** the names the preamble defines (source.ts's \LXname, \LXcaptions): without babel, and by babel's language */
  captionAdds: CaptionAdds
  /** natbib: its citation punctuation on the first run (no .aux yet) and on later ones (the .aux's \bibstyle) */
  /** cite.sty: its options */
  cite: CiteOptions | null
  natbib: { first: NatStyle; later: NatStyle; /** \bibhang, 1em in the font selected as it loads */ hang: number; /** \bibsep, \@listi's \itemsep plus \parsep as it loads */ sep: GlueSpec } | null
  /** algorithm.sty, algpseudocode (and its noend option) */
  algorithm: AlgorithmPackages
  /** babel: its languages, the main one, and whether it was loaded before hyperref (its \AtBeginDocument first) */
  babel: (Babel & { beforeHyperref: boolean }) | null
  /** \figurename, \contentsname …: the main language's captions (LaTeX's without babel) */
  names: Captions
  /** between \begin{document} and \end{document} */
  body: string
  /** float.sty (algorithm.sty loads it): [H] */
  usesFloat: boolean
  /** parskip.sty: its lists (\@listI, \@listii, \@listiii) and its patches of \@startsection, \@xsect and \@starttoc */
  parskip: boolean
}

/** The font in effect in the preamble: T1 or not, in the families of the font packages loaded by then */
interface PreambleFont { t1: boolean; fonts: FontSetup }

/** The font packages (#340) and what each sets: lmodern.sty's \rmdefault, \sfdefault and \ttdefault, and its math fonts;
 *  PSNFSS's times.sty (all three), helvet.sty (\sfdefault, its scaled= option read by ot1phv.fd and the others as they load),
 *  courier.sty (\ttdefault) and palatino.sty (Palatino, with times.sty's sans and typewriter) */
const FONT_PACKAGES = ["lmodern", "times", "helvet", "courier", "palatino"]
/** packages that change nothing here (#71), with the only options each accepts: loaded silently then. Any other option
 *  is rejected instead of discarded, so an option this pipeline does not model cannot silently change the output.
 *  microtype is not one of them: its protrusion and expansion change the output, so it stays Unsupported. inputenc
 *  only with utf8 (the pipeline reads UTF-8) */
const NOOP_PACKAGES = new Map<string, readonly string[]>([
  ["inputenc", ["utf8"]],
  ["latexsym", []],
  ["fixltx2e", []],
  ["etex", []],
  ["textcomp", []],
])
function fontPackage(name: string, f: FontSetup, options: string | null = null): FontSetup {
  if (options !== null && name !== "helvet") throw new Unsupported(`preamble: \\usepackage[${options}]{${name}}`)
  switch (name) {
    case "lmodern": return { ...f, rm: "lmr", sf: "lmss", tt: "lmtt", math: "lmodern" }
    case "times": return { ...f, rm: "ptm", sf: "phv", tt: "pcr" }
    case "courier": return { ...f, tt: "pcr" }
    case "palatino": return { ...f, rm: "ppl", sf: "phv", tt: "pcr" }
    case "helvet": {
      // \define@key{Hel}{scaled}[.95]{\def\Hv@scale{#1}}
      let scale = f.phvScale
      for (const o of (options ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
        const m = o.match(/^scaled\s*(?:=\s*(\d*\.?\d+))?$/)
        if (!m) throw new Unsupported(`helvet option ${o}`)
        scale = m[1] ?? ".95"
      }
      return { ...f, sf: "phv", phvScale: scale }
    }
  }
  throw new Unsupported(`preamble: \\usepackage{${name}}`)
}

export function readPreamble(src: string): Preamble {
  const { cls, option, extras, unknown: classUnknown } = documentClass(src)
  // (languages are global options babel reads)
  const usesBabel = /^[^%\n]*\\usepackage\s*(?:\[[^\]]*\])?\{[^}]*\bbabel\b/m.test(src.slice(0, src.indexOf("\\begin{document}")))
  const unknown = classUnknown.filter((o) => !(usesBabel && isBabelLanguage(o)))
  if (unknown.length) throw new Unsupported(`class option ${unknown.join(",")}`)
  let babel: Preamble["babel"] = null
  const loadBabel = (own: string[], beforeHyperref: boolean) => {
    if (babel) throw new Unsupported("babel loaded twice") // (LaTeX: Option clash, or nothing)
    babel = { ...babelOptions(own, classUnknown.filter(isBabelLanguage)), beforeHyperref }
  }
  if (!["article", "report", "book", "letter", "amsart", "scrartcl", "memoir"].includes(cls)) throw new Unsupported(`class ${cls}`)
  let k = classData(cls, option, extras)
  // memoir: its chapter style and the layout commands, in order (memoir.ts)
  const memoir: Memoir | null = cls === "memoir" ? { chapterstyle: "default", openany: /\\documentclass\s*\[[^\]]*\bopenany\b/.test(src), layout: [] } : null
  // letter.cls sets \longindentation to .5\textwidth and \medskipamount to \parskip when it loads
  const classTextwidth = k.dimens.textwidth, medskipamount = k.glue.parskip.width
  // \begin{document} and \end{document} outside comments
  const at = (re: RegExp) => { for (const m of src.matchAll(re)) if (!/(^|[^\\])%/.test(src.slice(src.lastIndexOf("\n", m.index!) + 1, m.index))) return m.index!; return -1 }
  const begin = at(/\\begin\{document\}/g), end = at(/\\end\{document\}/g)
  let pre = src.slice(0, begin).replace(/(^|[^\\])%.*$/gm, "$1")
  const amsTop: AmsTop | null = cls === "amsart" ? { title: null, authors: [], addresses: [], date: null, subjclass: null, keywords: null, thanks: [] } : null
  if (amsTop) pre = amsTopMatter(pre, amsTop, false)
  // \lstset{…}, which may run over lines
  let lstBase: LstOptions = LST_DEFAULTS
  let tabularx: Preamble["tabularx"] = null
  let longtable: Preamble["longtable"] = null
  let multicol = false
  let colortbl = false
  // (amsart loads amsmath and amsfonts and has amsthm's code: \usepackage{amsthm} does nothing)
  let usesListings = false, usesUrl = false, usesMultirow = false, usesXcolor = false, usesAmsthm = cls === "amsart"
  let booktabsFont: PreambleFont | null = null // booktabs loaded: its em and ex are the font's then
  let thmStyle: ThmStyle = "plain"
  const thmDefs = new Map<string, TheoremDef>()
  const colorDefs: [string, string, string][] = [] // \definecolor
  // \tikzset{…} and \tikzstyle…, which may run over lines: on one
  pre = pre.replace(/\\tikz(?:cd)?set\s*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}/g, (m) => m.replace(/\s*\n\s*/g, " "))
  // and \lstdefinestyle{name}{…}, in order
  for (let m = pre.match(/\\lst(set|definestyle)\s*\{/); m; m = pre.match(/\\lst(set|definestyle)\s*\{/)) {
    const i = m.index!
    const group = (k: number) => { // the braced group at k, and the index after it
      let depth = 0, j = k
      for (; j < pre.length; j++) { if (pre[j] === "{") depth++; else if (pre[j] === "}" && --depth === 0) break }
      if (j >= pre.length) throw new Unsupported(`preamble: ${m[0]}`)
      return [pre.slice(k + 1, j), j + 1] as const
    }
    const [a, j] = group(i + m[0].length - 1)
    if (m[1] === "set") { lstBase = lstOptions(a, lstBase); pre = pre.slice(0, i) + pre.slice(j); continue }
    const k = pre.slice(j).match(/^\s*\{/)
    if (!k) throw new Unsupported(`preamble: \\lstdefinestyle{${a}} without its keys in braces`)
    const [keys, e] = group(j + k[0].length - 1)
    lstBase = lstDefineStyle(a, keys, lstBase)
    pre = pre.slice(0, i) + pre.slice(e)
  }
  let pagestyle = cls === "book" || cls === "amsart" || cls === "memoir" ? "headings" : "plain"
  let amsmath = cls === "amsart"
  const mathPackages: MathPackages = cls === "amsart" ? { amsfonts: true } : {}
  let enumitem: Enumitem | null = null
  // \ps@headings defines \chaptermark and \sectionmark (book runs it when loaded); a later \pagestyle
  // keeps them, and only \@mkboth goes back to \@gobbletwo
  let markDefs: Preamble["markDefs"] = cls === "book" || cls === "memoir" ? "headings" : null
  let fancy: FancyHdr | null = null
  let scrlayer: ScrPage | null = null
  let fancyGeometry: number | null = null // how many geometry calls came before the first \pagestyle{fancy}
  let hyper = false // hyperref, with the dvips driver
  let titlesecHyperref = false
  const hyperOpts = hyperDefaults()
  let hyperNotes = true
  let nameref = false // (hyperref loads it)
  let cleveref = false
  const crefOptions: CrefOptions = { sort: true, compress: true, capitalise: false, abbrev: true, nameinlink: false }
  const crefNames: CrefNameDef[] = []
  let titlesec: TitleFormats | null = null
  let natbib: ReturnType<typeof natbibOptions> | null = null
  let cite: CiteOptions | null = null
  let natbibAt: { font: PreambleFont; lengths: number; parskip: boolean } | null = null // the font, the \setlength's and parskip.sty before natbib
  let setspace: SetSpace | null = null
  const algorithm: AlgorithmPackages = { algorithm: false, algpseudocode: false, noend: false }
  const bibstyles: string[] = [] // the .aux's \bibstyle lines, in order
  const title: { title?: string; author?: string; date?: string } = {}
  const komaTitle: KomaTitle = {}
  let t1 = false
  let fonts: FontSetup = CM_FONTS // the font packages' families and math fonts
  let familydefault: "rm" | "sf" | "tt" = "rm" // \familydefault: \rmdefault, \sfdefault or \ttdefault (\LXfamilydefault, source.ts)
  // the font selected in the preamble, whose em and ex lengths read there take: the class's \normalsize until fontenc
  // selects again (a font package only changes what the next \selectfont takes)
  let selected: PreambleFont = { t1: false, fonts: CM_FONTS }
  const kClass = k
  if (memoir) { const r = kClass.sizes.normalsize.font, f = loadFont(dataFont(r.name), r.at); memoir.units = { em: f.params[QUAD], ex: f.params[X_HEIGHT] } }
  const komaRelative = isKoma(cls) && [...extras].reverse().find((x) => x.startsWith("parskip="))?.match(/[+*]$/) != null
  const selectedFont = (p: PreambleFont) => { let x = withFonts(kClass, p.fonts); if (p.t1) x = withT1(x, cls); const r = x.sizes.normalsize.font; return loadFont(dataFont(r.name), r.at) }
  const geometryOptions: string[] = []
  let titlesecFont: PreambleFont = selected // the font selected when titlesec loaded (its spacing, \the at load time)
  let geometryFont: PreambleFont = { t1: false, fonts: CM_FONTS } // the font selected when geometry read its keys
  let geometryStretch = "" // setspace's \baselinestretch when geometry last computed the layout (heightrounded, lines=)
  const lengths: [string, string, PreambleFont][] = [] // \setlength in the preamble (and the font selected by then: its em and ex)
  let usesArray = false
  let raggedbottom: number | null = null
  let usesFloat = false // float.sty (algorithm.sty loads it)
  let parskip = false
  let usesSiunitx = false
  let usesGraphicx = false
  let tikz: Preamble["tikz"] = null
  let siOpts = SI_DEFAULTS
  let usesCaption = false
  let usesSubcaption = false
  // caption.sty's and subcaption's options and \captionsetup, in order: keys set at once (null: a list) and whether T1
  // the font selected by then (the em and ex of their lengths)
  const captionOps: { list: string | null; src: string; font: PreambleFont; /** babel loaded by then (its \\AtBeginDocument first) */ babel: boolean }[] = []
  const loadCaption = (opts: string | null) => {
    if (usesCaption && opts !== null) throw new Unsupported("caption loaded twice with options") // (LaTeX: Option clash)
    usesCaption = true
    if (opts !== null) captionOps.push({ list: null, src: opts, font: selected, babel: !!babel })
  }
  const loadSubcaption = (opts: string | null) => {
    if (usesSubcaption) { if (opts !== null) throw new Unsupported("subcaption loaded twice with options"); return }
    if (!usesCaption) loadCaption(null)
    usesSubcaption = true
    // \caption@ExecuteOptions{subcaption}{font+=smaller,…}, then its options, each as \captionsetup[sub]
    captionOps.push({ list: "sub", src: "font+=smaller,labelformat=parens,labelsep=space,skip=6pt,list=0,hypcap=0", font: selected, babel: !!babel })
    if (opts !== null) captionOps.push({ list: "sub", src: opts, font: selected, babel: !!babel })
  }
  // \captionsetup and caption's options over more than one line: on one
  pre = pre.replace(/\\usepackage\[[^\]]*\]\{(?:(?:sub)?caption|hyperref)\}/g, (m) => m.replace(/\s*\n\s*/g, " "))
  const chars = pre.split("")
  for (const m of pre.matchAll(/\\(?:captionsetup|hypersetup)\b[^{]*\{/g)) { // (spaces for newlines: the indices stay)
    for (let j = m.index! + m[0].length, depth = 1; j < chars.length && depth; j++) {
      if (chars[j] === "{") depth++; else if (chars[j] === "}") depth--; else if (chars[j] === "\n") chars[j] = " "
    }
  }
  // \title, \author and \date over more than one line: on one (a line's end is a space; a blank line, \par, is an error)
  for (const m of pre.matchAll(/\\(?:title|author|date|subtitle|subject|publishers)\s*\{/g)) {
    for (let j = m.index! + m[0].length, depth = 1; j < chars.length && depth; j++) {
      if (chars[j] === "\\") j++
      else if (chars[j] === "{") depth++; else if (chars[j] === "}") depth--
      else if (chars[j] === "\n") { if (/^\n[ \t]*\n/.test(pre.slice(j))) throw new Unsupported(`a blank line in ${m[0]}…}`); chars[j] = " " }
    }
  }
  pre = chars.join("")
  const columnTypes: Preamble["columnTypes"] = {}
  const letterInfo: { signature?: string; address?: string; name?: string } = {}
  const newCounters: [string, string | null][] = []
  const counterFormats = new Map<string, string>()
  const counterWithin = new Map<string, string>()
  let stretch = ""
  const captionAdds = new Map<string, [keyof Captions, string][]>()
  const operators: [string, string, boolean][] = [] // \DeclareMathOperator(*){\cmd}{name}
  const paired: [string, string, string][] = [] // \DeclarePairedDelimiter{\cmd}{left}{right}
  for (const line of pre.split("\n").map((l) => l.trim()).filter(Boolean)) {
    if (/^\\documentclass\b/.test(line)) continue
    // packages whose effect the pipeline already has (inputenc: UTF-8 is LaTeX's default input encoding): loaded
    // silently, with the options allowed for each (#71). Any other option is rejected rather than discarded: silently
    // ignoring one can change the output. Other inputenc encodings would be misdecoded: Unsupported
    const noop = line.match(/^\\usepackage(?:\[([^\]]*)\])?\{([a-z0-9]+)\}$/)
    const allowedOptions = noop ? NOOP_PACKAGES.get(noop[2]) : undefined
    if (noop && allowedOptions) {
      const options = noop[1]?.split(",").map((o) => o.trim()).filter(Boolean) ?? []
      if (!options.every((o) => allowedOptions.includes(o))) throw new Unsupported(`preamble: ${line}`)
      continue
    }
    if (line === "\\usepackage{fontenc}") continue
    if (line === "{}") continue // a definition the expander took out
    if (memoir) {
      // (memoir with the font packages alone: what it loads itself, array, booktabs, nameref …, and its own versions of
      // what other packages patch are not modeled with them)
      const mp = line.match(/^\\usepackage\s*(?:\[[^\]]*\])?\s*\{([^{}]*)\}$/)
      const other = mp?.[1].split(",").map((n) => n.trim()).find((n) => !["fontenc", "inputenc", ...FONT_PACKAGES].includes(n))
      if (other) throw new Unsupported(`${other} with memoir`)
      if (memoirCommand(memoir, line, selected)) continue
      if (/^\\pagestyle\{/.test(line) && !/^\\pagestyle\{(?:empty|plain|headings)\}$/.test(line)) throw new Unsupported(`memoir's ${line}`)
      if (/^\\(?:setlength|raggedbottom|flushbottom|title|author|date|newcounter|counterwithin|LX)/.test(line)) throw new Unsupported(`preamble: ${line} with memoir`)
    }
    const sl = line.match(/^\\setlength\{\\(parindent|parskip|headheight|extrarowheight|columnsep|columnseprule)\}\{([^{}]*)\}$/)
    if (sl) {
      if (sl[1] === "extrarowheight" && !usesArray) throw new Unsupported(`preamble: ${line}`) // (array.sty defines it)
      lengths.push([sl[1], sl[2], selected]); continue
    }
    if (line === "\\usepackage[table]{xcolor}") { usesXcolor = colortbl = usesArray = true; continue } // (colortbl after xcolor)
    const ltc = line.match(/^\\setcounter\{LTchunksize\}\{\s*(\d+)\s*\}$/)
    if (ltc) { if (!longtable || Number(ltc[1]) < 1) throw new Unsupported(`preamble: ${line}`); longtable.chunksize = Number(ltc[1]); continue }
    const txc = line.match(/^\\LXtabularxcolumn\{(.*)\}$/) // (source.ts: \renewcommand{\tabularxcolumn}[1]{spec})
    if (txc) { if (!tabularx) throw new Unsupported(`preamble: ${line}`); tabularx.column = txc[1]; continue }
    const ncol = line.match(/^\\newcolumntype\{?([A-Za-z])\}?\s*(?:\[(\d)\])?\s*\{(.*)\}$/)
    if (ncol) {
      // (array.sty keeps the first definition of a column type: tabularx's X)
      if (!usesArray || "clrmbpwW".includes(ncol[1]) || ncol[1] === "X" && tabularx || ncol[1] in columnTypes || !balanced(ncol[3])) throw new Unsupported(`preamble: ${line}`)
      columnTypes[ncol[1]] = { n: Number(ncol[2] ?? 0), spec: ncol[3] }; continue
    }
    const nc = line.match(/^\\newcounter\{([a-zA-Z]+)\}(?:\[([a-zA-Z]+)\])?$/)
    if (nc) { newCounters.push([nc[1], nc[2] ?? null]); continue }
    // \counterwithin{c}{parent} (amsmath's \numberwithin): equation, figure or table reset by a sectioning counter, and
    // (unless \counterwithin*) \the<c> \the<parent>.\arabic{c} (or the style given)
    const cw = line.match(/^\\(numberwithin|counterwithin)(\*)?\s*(?:\[\\(arabic|roman|Roman|alph|Alph)\])?\s*\{(equation|figure|table)\}\s*\{(chapter|section|subsection|subsubsection)\}$/)
    if (cw) {
      if (cw[1] === "numberwithin" && (!amsmath || cw[2]) || cw[5] === "chapter" && cls !== "report" && cls !== "book") throw new Unsupported(`preamble: ${line}`)
      counterWithin.set(cw[4], cw[5])
      if (!cw[2]) counterFormats.set(cw[4], `\\the${cw[5]}.\\${cw[3] ?? "arabic"}{${cw[4]}}`)
      continue
    }
    // a name (\figurename …) the preamble defines, or \addto\captions<lang> adds to babel's
    const lxn = line.match(/^\\LXname\{([A-Za-z]+)\}\{(.*)\}$/) ?? line.match(/^\\LXcaptions\{([a-z]+)\}\{([A-Za-z]+)\}\{(.*)\}$/)
    if (lxn) {
      const [lang, name, text] = lxn.length === 3 ? ["", lxn[1], lxn[2]] : [lxn[1], lxn[2], lxn[3]]
      captionAdds.set(lang, [...captionAdds.get(lang) ?? [], [name as keyof Captions, text]]); continue
    }
    // the kernel's \baselinestretch (source.ts): every size's \baselineskip and strut from \begin{document}'s \selectfont
    const lxs = line.match(/^\\LXstretch\{(.*)\}$/)
    if (lxs && cls === "amsart") throw new Unsupported("\\linespread or \\baselinestretch with amsart") // (its \linespacing is the \baselineskip as it loads)
    if (lxs) { stretch = lxs[1]; continue }
    const lxthe = line.match(/^\\LXthe\{([A-Za-z]+)\}\{(.*)\}$/) // (source.ts: \renewcommand{\the<counter>}{body})
    if (lxthe) { counterFormats.set(lxthe[1], lxthe[2]); continue }
    // \familydefault, which \normalfont reads: the family the next one selects (fontenc's, \begin{document}'s)
    const lxf = line.match(/^\\LXfamilydefault\{(rm|sf|tt)\}$/)
    if (lxf) { if (cls === "letter") throw new Unsupported("\\familydefault with letter"); familydefault = lxf[1] as "rm" | "sf" | "tt"; continue }
    // (fontenc selects the font, \usefont\encodingdefault\familydefault…: T1 in the family \familydefault names then)
    if (line === "\\usepackage[T1]{fontenc}") { t1 = true; selected = { t1, fonts: familyDefault(fonts, familydefault) }; continue }
    // parskip.sty (its current release, no options): \parskip .5\baselineskip plus 2pt, \parindent 0pt as it loads
    if (line === "\\usepackage{parskip}") {
      if (parskip || setspace || cls === "letter") throw new Unsupported(`preamble: ${line}${cls === "letter" ? " with letter" : ""}`)
      parskip = true
      lengths.push(["parskip", `${printScaled(times(".5", k.glue.baselineskip.width))}pt plus 2pt`, selected], ["parindent", "0pt", selected]); continue
    }
    const geo = line.match(/^\\usepackage(?:\[([^\]]*)\])?\{geometry\}$/) ?? line.match(/^\\geometry\{(.*)\}$/)
    if (geo) {
      // (its keys are read as it loads and at each \geometry, in the font selected then)
      if (geometryOptions.length && (geometryFont.t1 !== selected.t1 || geometryFont.fonts !== selected.fonts)) throw new Unsupported("\\geometry after fontenc changed the font")
      geometryOptions.push(geo[1] ?? ""); geometryStretch = setspace?.stretch ?? ""; geometryFont = selected; continue
    }
    const nb = line.match(/^\\usepackage(?:\[([^\]]*)\])?\{natbib\}$/)
    const ct = line.match(/^\\usepackage(?:\[([^\]]*)\])?\{cite\}$/)
    if (ct) { if (cite && ct[1] !== undefined) throw new Unsupported("cite loaded twice with options"); cite ??= citeOptions(ct[1] ?? ""); continue } // (LaTeX: Option clash)
    if (nb) { natbib = natbibOptions(nb[1] ?? ""); natbibAt = { font: selected, lengths: lengths.length, parskip }; continue }
    const ss = line.match(/^\\usepackage(?:\[([^\]]*)\])?\{setspace\}$/)
    if (ss) { setspace = setspaceOptions(ss[1] ?? "", option); if (hyper) hyperNotes = false; if (algorithm.algorithm || usesFloat) algorithm.singleHere = true; continue }
    if (setspace && setspaceCommand(setspace, line, option)) continue
    // in the preamble, \bibliographystyle writes its \bibstyle at \begin{document} (\AtBeginDocument)
    const bs = line.match(/^\\bibliographystyle\{([^{}]*)\}$/)
    if (bs) { bibstyles.push(bs[1].trim()); continue }
    const ap = line.match(/^\\usepackage\[(noend|end)\]\{algpseudocode\}$/)
    if (ap) {
      if (algorithm.algpseudocode) throw new Unsupported("algpseudocode loaded twice") // (LaTeX: Option clash)
      algorithm.algpseudocode = true; algorithm.noend = ap[1] === "noend"; continue
    }
    const bab = line.match(/^\\usepackage\[([^\]]*)\]\{babel\}$/)
    if (bab && cls === "amsart") throw new Unsupported("babel with amsart") // (its \hyphenation exceptions are \language 0's)
    if (bab) { loadBabel(bab[1].split(",").map((o) => o.trim()).filter(Boolean), !hyper); continue }
    const cpo = line.match(/^\\usepackage\[([^\]]*)\]\{(caption|subcaption)\}$/)
    if (cpo) { if (cpo[2] === "caption") loadCaption(cpo[1]); else loadSubcaption(cpo[1]); continue }
    // \captionsetup{keys} at once, \captionsetup[type]{keys} into the type's list
    const cs = line.match(/^\\captionsetup\s*(?:\[([a-z]+)\])?\s*\{(.*)\}$/)
    if (cs) {
      if (!usesCaption || cs[1] !== undefined && !CAPTION_LISTS.includes(cs[1])) throw new Unsupported(`preamble: ${line}`)
      captionOps.push({ list: cs[1] ?? null, src: cs[2], font: selected, babel: !!babel }); continue
    }
    const sx = line.match(/^\\usepackage\[(.*)\]\{siunitx\}$/) ?? line.match(/^\\sisetup\s*\{(.*)\}$/)
    if (sx) {
      if (line.startsWith("\\sisetup") !== usesSiunitx) throw new Unsupported(`preamble: ${line}`) // (siunitx loaded once, before \sisetup)
      siOpts = siOptions(sx[1], siOpts); usesSiunitx = true; usesArray = true; continue // (siunitx loads array)
    }
    // cleveref's options (english, its default language): sorting and compressing, capitalise, noabbrev, nameinlink
    const cro = line.match(/^\\usepackage\[([^\]]*)\]\{cleveref\}$/)
    if (cro) {
      if (cleveref) throw new Unsupported("cleveref loaded twice")
      for (const o of cro[1].split(",").map((x) => x.trim()).filter(Boolean)) {
        if (o === "sort") Object.assign(crefOptions, { sort: true, compress: false })
        else if (o === "compress") Object.assign(crefOptions, { sort: false, compress: true })
        else if (o === "sort&compress") Object.assign(crefOptions, { sort: true, compress: true })
        else if (o === "nosort") Object.assign(crefOptions, { sort: false, compress: false })
        else if (o === "capitalise" || o === "capitalize") crefOptions.capitalise = true
        else if (o === "noabbrev") crefOptions.abbrev = false
        else if (o === "nameinlink") crefOptions.nameinlink = true
        else if (o !== "english") throw new Unsupported(`cleveref option ${o}`)
      }
      cleveref = true; continue
    }
    const crn = line.match(/^\\(crefname|Crefname)\{([A-Za-z]+)\}\{([^{}\\]*)\}\{([^{}\\]*)\}$/)
    if (crn) {
      if (!cleveref) throw new Unsupported(`preamble: ${line}`)
      crefNames.push([crn[1] === "crefname" ? "cref" : "Cref", crn[2], crn[3], crn[4]]); continue
    }
    const ei = line.match(/^\\usepackage\[([^\]]*)\]\{enumitem\}$/)
    if (ei) { if (enumitem) throw new Unsupported(`preamble: ${line}`); enumitem = enumitemOptions(ei[1]); continue }
    if (enumitem && setlist(enumitem, line)) continue
    // \hypersetup{keys} after hyperref, as its options
    const hs = line.match(/^\\hypersetup\s*\{(.*)\}$/)
    if (hs) { if (!hyper) throw new Unsupported(`preamble: ${line}`); hyperOptions(hyperOpts, hs[1]); continue }
    const hv = line.match(/^\\usepackage\[([^\]]*)\]\{helvet\}$/)
    if (hv) { if (cls === "letter") throw new Unsupported("helvet with letter"); fonts = fontPackage("helvet", fonts, hv[1]); continue }
    // tikz-cd.sty: tikz and its cd library, which loads matrix, quotes and arrows.meta (tikz/cd.ts); before the packages
    // read by name below, whose names may have a hyphen too
    if (/^\\usepackage\{tikz-cd\}$/.test(line)) {
      tikz ??= { libraries: [], sets: [] }
      usesXcolor = usesGraphicx = true
      tikz.libraries.push("cd", "matrix", "quotes", "arrows.meta"); continue
    }
    const hpo = line.match(/^\\usepackage\[(.*)\]\{hyperref\}$/)
    if (hpo) {
      if (hyper) throw new Unsupported("hyperref loaded twice with options") // (LaTeX: Option clash)
      hyperOptions(hyperOpts, hpo[1])
    }
    const pk = hpo ? [line, "hyperref"] : line.match(/^\\usepackage\{([a-z,\s-]+)\}$/)
    if (pk) {
      // packages whose loading alone changes nothing on the page (amssymb and amsfonts only declare
      // fonts, amsthm only environments, graphicx only \includegraphics; xspace's \xspace the expander reads)
      const names = pk[1].split(",").map((n) => n.trim())
      const unknown = names.filter((n) => !["amsmath", "amssymb", "amsfonts", "amsthm", "graphicx", "hyperref", "enumitem", "listings", "xcolor", "booktabs", "url", "fancyhdr", "scrlayer-scrpage", "cleveref", "titlesec", "algorithm", "algpseudocode", "multirow", "array", "siunitx", "caption", "subcaption", "nameref", "tikz", "babel", "float", "xspace", "mathrsfs", "mathtools", "tabularx", "longtable", "multicol", "colortbl", "dcolumn", "cite", ...FONT_PACKAGES].includes(n))
      for (const n of names.filter((x) => FONT_PACKAGES.includes(x))) {
        if (cls === "letter") throw new Unsupported(`${n} with letter`) // (its \@listI in em of the font at the list)
        fonts = fontPackage(n, fonts)
      }
      if (names.includes("booktabs")) booktabsFont = selected
      // (float.sty after hyperref: its \caption replaces hyperref's, and hyperref saw no float.sty to patch)
      for (const f of ["algorithm", "float"]) if (names.includes(f) && !usesFloat && (hyper || names.includes("hyperref") && names.indexOf("hyperref") < names.indexOf(f))) algorithm.afterHyperref = true
      if (names.includes("algorithm") || names.includes("float")) usesFloat = true
      if (names.includes("hyperref")) {
        // (hyperref's titlesec patches when titlesec came first: \ttl@Hy@saveanchor's anchors, \ttl@Hy@steplink's)
        if (titlesec || names.indexOf("titlesec") >= 0 && names.indexOf("titlesec") < names.indexOf("hyperref")) titlesecHyperref = true
        hyper = true
      }
      if (names.includes("nameref")) nameref = true
      if (names.includes("babel")) loadBabel([], !(hyper && (!names.includes("hyperref") || names.indexOf("hyperref") < names.indexOf("babel"))))
      if (names.includes("enumitem")) enumitem ??= enumitemOptions("")
      if (names.includes("listings")) usesListings = true
      if (names.includes("xcolor")) usesXcolor = true
      if (names.includes("graphicx")) usesGraphicx = true
      // tikz loads pgf, which loads graphicx and xcolor
      if (names.includes("tikz")) { tikz ??= { libraries: [], sets: [] }; usesXcolor = usesGraphicx = true }
      if (names.includes("amsthm")) usesAmsthm = true
      if (names.includes("url")) usesUrl = true
      if (names.includes("multirow")) usesMultirow = true
      if (names.includes("array")) usesArray = true
      if (names.includes("longtable")) longtable ??= { chunksize: 200 }
      if (names.includes("multicol")) multicol = true
      if (names.includes("colortbl")) { colortbl = true; usesArray = true } // (it loads array and color)
      if (names.includes("tabularx")) { // (tabularx loads array)
        if ("X" in columnTypes) throw new Unsupported(`${line} after \\newcolumntype{X}`)
        tabularx ??= { column: "p{#1}" }; usesArray = true
      }
      if (names.includes("cite")) cite ??= citeOptions("")
      if (names.includes("dcolumn")) { // (dcolumn loads array; array.sty keeps a column type's first definition)
        if ("D" in columnTypes && columnTypes.D !== DCOLUMN_TYPE) throw new Unsupported(`${line} after \\newcolumntype{D}`)
        columnTypes.D = DCOLUMN_TYPE; usesArray = true
      }
      if (names.includes("siunitx")) {
        if (usesSiunitx) throw new Unsupported(`preamble: ${line}`)
        usesSiunitx = true; usesArray = true // (siunitx loads array)
      }
      for (const n of names) { if (n === "caption") loadCaption(null); else if (n === "subcaption") loadSubcaption(null) } // (subcaption loads caption)
      if (names.includes("algorithm")) algorithm.algorithm = true
      if (names.includes("algpseudocode")) algorithm.algpseudocode = true
      if (unknown.length) throw new Unsupported(`preamble: ${line}`)
      // cleveref patches amsmath's and amsthm's commands (loaded later, they would undo it) and hyperref's
      if (cleveref && names.some((n) => ["amsmath", "mathtools", "amsthm", "hyperref"].includes(n))) throw new Unsupported(`${line} after cleveref`)
      if (names.includes("cleveref")) {
        if (names.some((n) => ["amsmath", "mathtools", "amsthm", "hyperref"].includes(n) && names.indexOf(n) > names.indexOf("cleveref"))) throw new Unsupported(`${line} after cleveref`)
        cleveref = true
      }
      if (names.includes("amsmath") || names.includes("mathtools")) amsmath = true // (mathtools loads amsmath)
      if (names.includes("mathtools")) mathPackages.mathtools = true
      if (names.includes("amssymb")) mathPackages.amssymb = true
      if (names.includes("amssymb") || names.includes("amsfonts")) mathPackages.amsfonts = true
      if (names.includes("mathrsfs")) mathPackages.mathrsfs = true
      if (names.includes("titlesec")) {
        if (cls !== "article") throw new Unsupported(`titlesec with ${cls}`)
        titlesec = titlesecDefaults(); titlesecFont = selected
      }
      if (names.includes("scrlayer-scrpage")) {
        // (its options: the lines, the marks, the widths; with another class its fields are the standard set's)
        if (!isKoma(cls) || /^\\usepackage\s*\[/.test(line)) throw new Unsupported(isKoma(cls) ? `preamble: ${line}` : `scrlayer-scrpage with ${cls}`)
        scrlayer = scrDefaults(); pagestyle = "scrheadings" // (\pagestyle{scrheadings} as it loads)
      }
      if (names.includes("fancyhdr")) {
        fancy = fancyDefaults(!!k.ints.twoside); markDefs = "fancyhdr"
      }
      continue
    }
    // letter's \signature, \address and \name
    // amsthm: \theoremstyle{style}, \newtheorem{name}[shared]{Title}, \newtheorem{name}{Title}[within], \newtheorem*{name}{Title}
    const tst = line.match(/^\\theoremstyle\{(plain|definition|remark)\}$/)
    if (tst) { thmStyle = tst[1] as ThmStyle; continue }
    const nt = line.match(/^\\newtheorem(\*)?\{([A-Za-z]+)\}(?:\[([A-Za-z]+)\])?\{([^{}\\]*)\}(?:\[([A-Za-z]+)\])?$/)
    if (nt) {
      const [, star, name, shared, title, within] = nt
      if (star && (shared || within)) throw new Unsupported(`preamble: ${line}`)
      if (within && !["chapter", "section", "subsection"].includes(within)) throw new Unsupported(`\\newtheorem within ${within}`)
      if (shared && !thmDefs.get(shared)?.counter) throw new Unsupported(`\\newtheorem sharing ${shared}`)
      thmDefs.set(name, { title: title.trim(), style: thmStyle, counter: star ? null : shared ? thmDefs.get(shared)!.counter : name, within: shared ? thmDefs.get(shared)!.within : within ?? null, ...(cleveref ? { crefNamed: true } : {}) })
      if (!star && !shared) newCounters.push([name, within ?? null])
      continue
    }
    // amsopn's \DeclareMathOperator{\cmd}{name}: \cmd is \qopname\newmcodes@ o{name}, as \operatorname{name} (m, \operatorname*, with *)
    const op = line.match(/^\\DeclareMathOperator(\*)?\s*\{\\([A-Za-z]+)\}\s*\{([^{}]*)\}$/)
    if (op) {
      if (!amsmath) throw new Unsupported("\\DeclareMathOperator without amsmath")
      operators.push([op[2], op[3], !!op[1]]); continue
    }
    // mathtools's \DeclarePairedDelimiter{\cmd}{left}{right}: \cmd, \cmd*, \cmd[\big] (parse.ts's \LXpaired)
    const pd = line.match(/^\\DeclarePairedDelimiter\s*(?:\{\\([A-Za-z]+)\}|\\([A-Za-z]+))\s*\{([^{}]*)\}\s*\{([^{}]*)\}$/)
    if (pd) {
      if (!mathPackages.mathtools) throw new Unsupported("\\DeclarePairedDelimiter without mathtools")
      paired.push([pd[1] ?? pd[2], pd[3].trim(), pd[4].trim()]); continue
    }
    // TikZ's libraries whose loading changes nothing on the page but what the engine models (tikz/options.ts),
    // and style definitions
    const tl = line.match(/^\\usetikzlibrary\s*\{([^{}]*)\}$/)
    if (tl && tikz) {
      const libs = tl[1].split(",").map((x) => x.trim()).filter(Boolean)
      if (libs.some((x) => !["positioning", "arrows.meta", "calc", "plotmarks", "shapes.geometric", "matrix", "quotes", "cd"].includes(x))) throw new Unsupported(`preamble: ${line}`)
      if (libs.includes("cd")) libs.push("matrix", "quotes", "arrows.meta")
      tikz.libraries.push(...libs); continue
    }
    if (tikz && /^\\tikz(?:(?:cd)?set\s*\{.*\}|style\b.*)$/.test(line)) { tikz.sets.push(line); continue }
    const dc = line.match(/^\\definecolor\{([^{}]*)\}\{([^{}]*)\}\{([^{}]*)\}$/)
    if (dc) { colorDefs.push([dc[1], dc[2], dc[3]]); continue }
    const lt = cls === "letter" ? line.match(/^\\(signature|address|name)\{(.*)\}$/) : null
    if (lt) { letterInfo[lt[1] as keyof typeof letterInfo] = lt[2].trim(); continue }
    // (KOMA-Script's \subtitle, \subject and \publishers)
    const kt = isKoma(cls) ? line.match(/^\\(subtitle|subject|publishers)\{(.*)\}$/) : null
    if (kt) { komaTitle[kt[1] as keyof KomaTitle] = kt[2].trim(); continue }
    if (isKoma(cls) && /^\\(?:titlehead|extratitle|frontispiece|dedication|uppertitleback|lowertitleback)(?![A-Za-z])/.test(line)) throw new Unsupported(`preamble: ${line}`)
    const t = line.match(/^\\(title|author|date)\{(.*)\}$/)
    if (t) { title[t[1] as keyof typeof title] = t[2].trim(); continue }
    if (fancy && fancyCommand(fancy, line)) continue
    if (scrlayer && scrCommand(scrlayer, line)) continue
    if (titlesec && (titleformat(titlesec, line) || titlespacing(titlesec, line))) continue
    // \raggedbottom (\@textbottom \vskip\z@\@plus.0001fil) and \flushbottom (\relax)
    if ((line === "\\raggedbottom" || line === "\\flushbottom") && cls !== "letter") { raggedbottom = line === "\\raggedbottom" ? 1 : 0; continue }
    const m = line.match(/^\\pagestyle\{(plain|empty|headings|myheadings|fancy|scrheadings)\}$/)
    // (scrlayer's page styles: scrheadings and its own empty)
    // (\pagestyle{plain}: plain.scrheadings' oninit hook sets the lines' lengths to 0pt outside any group)
    if (m && (scrlayer ? m[1] !== "scrheadings" && m[1] !== "empty" : m[1] === "scrheadings")) throw new Unsupported(`preamble: ${line}`)
    if (m && m[1] === "myheadings" && cls === "letter") throw new Unsupported("\\pagestyle{myheadings} in a letter")
    // (\ps@myheadings: \sectionmark and friends \@gobble, the heads \ps@headings's, from \markboth and \markright alone)
    if (m && (m[1] !== "fancy" || fancy)) {
      pagestyle = m[1]; if (pagestyle === "headings") markDefs = "headings"; if (pagestyle === "myheadings") markDefs = null
      if (pagestyle === "fancy") fancyGeometry ??= geometryOptions.length // (\headwidth set as \ps@fancy first runs)
      continue
    }
    throw new Unsupported(`preamble: ${line}`)
  }
  // (what uses \rmdefault's own fonts, or reads the family's name: not modeled with another default family)
  if (familydefault !== "rm" && (usesSiunitx || ((babel as Babel | null)?.languages.some((l) => l === "spanish" || l === "french") ?? false))) throw new Unsupported(`\\familydefault as \\${familydefault}default with ${usesSiunitx ? "siunitx" : "babel's spanish or french"}`)
  k = withFonts(k, familyDefault(fonts, familydefault))
  if (t1) k = withT1(k, cls)
  if (isKoma(cls)) k = withKomaParsizes(k, kClass, komaRelative)
  if (cls === "amsart") k = withAmsFootnotesep(withAmsMargins(k, kClass), kClass)
  const geo = { landscape: false }
  if (geometryOptions.length) {
    const f = selectedFont(geometryFont)
    const bs = geometryStretch ? { ...k.glue, baselineskip: { ...k.glue.baselineskip, width: times(geometryStretch, k.glue.baselineskip.width) } } : k.glue
    k = { ...geometry({ ...k, glue: bs }, geometryOptions, { em: f.params[QUAD], ex: f.params[X_HEIGHT] }, geo), glue: k.glue }
  }
  if (memoir) k = memoirLayout(k, memoir, (p) => { const f = selectedFont(p as PreambleFont); return { em: f.params[QUAD], ex: f.params[X_HEIGHT] } })
  let parskipAtNatbib = k.glue.parskip // (parskip.sty's \@listI: \parsep\parskip, the one in force as natbib runs \@listi)
  if (lengths.length) {
    for (const [i, [name, value, font]] of lengths.entries()) {
      if (i === natbibAt?.lengths) parskipAtNatbib = k.glue.parskip
      const f = selectedFont(font)
      // \baselineskip there is the class's \normalsize's (§ 455: a factor times its width; § 461: the glue itself when it
      // comes first); a \baselinestretch in force by then would depend on which \selectfont ran since: not modeled
      const internal = (cs: string): Internal | undefined => {
        if (cs !== "baselineskip") return undefined
        if (stretch || setspace) throw new Unsupported(`\\setlength{\\${name}}{${value}} with \\baselinestretch`)
        return { level: "glue", value: k.glue.baselineskip }
      }
      const units = { em: f.params[QUAD], ex: f.params[X_HEIGHT], internal }
      let g: GlueSpec
      try { g = parseGlue(value, units) } catch (e) { if (e instanceof Unsupported) throw e; throw new Unsupported(`\\setlength{\\${name}}{${value}}`) }
      if (name === "extrarowheight") k = { ...k, array: { extrarowheight: g.width } }
      else if (name === "parindent") k = { ...k, dimens: { ...k.dimens, parindent: g.width } }
      else if (name === "headheight" || name === "columnsep" || name === "columnseprule") k = { ...k, dimens: { ...k.dimens, [name]: g.width } }
      else k = { ...k, glue: { ...k.glue, parskip: g } }
    }
    if (lengths.length === natbibAt?.lengths) parskipAtNatbib = k.glue.parskip
  }
  if (parskip) {
    // \@listI (\normalsize's \@listi, and that of the sizes that keep it) and \@listii, \@listiii: \topsep\z@ \itemsep\z@;
    // \partopsep\z@ (\small and \footnotesize define their own \@listi)
    const g = { ...k.glue }, zero: GlueSpec = { width: 0, stretch: 0, stretchOrder: 0, shrink: 0, shrinkOrder: 0 }
    for (const at of [...Object.keys(k.sizes).filter((x) => x !== "small" && x !== "footnotesize").map((x) => `@${x}`), "2", "3"]) {
      const key = (p: string) => (at.startsWith("@") ? `list1${p}${at}` : `list${at}${p}`)
      if (!(key("topsep") in g)) throw new Unsupported(`parskip's lists: ${key("topsep")}`)
      Object.assign(g, { [key("topsep")]: zero, [key("itemsep")]: zero }) // (\parsep: lists.ts, the \parskip in force)
    }
    // (its \@listi as it loads: the current \topsep and \itemsep)
    Object.assign(g, { topsep: zero, itemsep: zero })
    for (const p of ["partopsep", "list1partopsep", "list2partopsep", "list3partopsep", ...Object.keys(k.sizes).map((x) => `list1partopsep@${x}`)]) if (p in g) g[p] = zero
    k = { ...k, glue: g }
  }
  // \begin{document}: \columnwidth\textwidth, in two columns \advance\columnwidth-\columnsep \divide\columnwidth\tw@
  if (k.ints.twocolumn) k = { ...k, dimens: { ...k.dimens, columnwidth: Math.trunc((k.dimens.textwidth - k.dimens.columnsep) / 2) } }
  if (usesArray && !k.array) k = { ...k, array: { extrarowheight: 0 } }
  if (raggedbottom !== null) k = { ...k, ints: { ...k.ints, raggedbottom } }
  let caption: CaptionSetup | null = null
  if (usesCaption) {
    caption = { keys: captionDefaults(!!k.ints.twoside), lists: {} }
    for (const op of captionOps) {
      // a length as \setlength reads it there: in the font then, \textwidth the class's (not geometry's, which sets it later)
      const f = selectedFont(op.font)
      const internal = (name: string) => name === "textwidth" && !geometryOptions.length ? { level: "dimen" as const, value: classTextwidth } : undefined
      const dim = (v: string) => parseDimen(v, { em: f.params[QUAD], ex: f.params[X_HEIGHT], internal })
      if (op.list === null) {
        // (figurename= and tablename= set the names at \begin{document}, \caption@newfloat's \AtBeginDocument: before
        // babel loaded, its captions come after and win)
        const names = caption.keys.names
        setCaptionKeys(caption.keys, op.src, "preamble", dim)
        if ((babel as Preamble["babel"]) && !op.babel) caption.keys.names = names
        continue
      }
      setCaptionKeys(copyKeys(caption.keys), op.src, "list", () => 0, op.list.endsWith("table") ? "table" : "figure") // (\caption@checkoptions)
      ;(caption.lists[op.list] ??= []).push(op.src)
    }
  }
  if (setspace) k = withSetspace(k, setspace)
  if (stretch) {
    // (setspace's own \baselinestretch, fancyhdr's \f@nch@reset of it and geometry's lines computed from \baselineskip: not modeled with it)
    if (setspace || fancy || geometryOptions.some((o) => /\b(?:lines|heightrounded)\b/.test(o))) throw new Unsupported(`\\baselinestretch with ${setspace ? "setspace" : fancy ? "fancyhdr" : "geometry's lines"}`)
    k = { ...k, sizes: stretchedSizes(k.sizes, stretch, null) } // (the display skips the class's)
  }
  const bb = babel as Preamble["babel"]
  if (bb) k = withBabel(k, bb)
  // (french's \xspace, after \ier, \fg and \FBtextellipsis, is \relax unless xspace.sty defined it)
  if (bb?.languages.includes("french") && /\\usepackage\s*(?:\[[^\]]*\])?\{[^}]*\bxspace\b/.test(src)) throw new Unsupported("babel's french with xspace")
  if (isSpanish(bb)) { // (spanish.ldf's accents in the texts the preamble sets, which the document typesets)
    for (const key of ["title", "author", "date"] as const) if (title[key] !== undefined) title[key] = markAccentHyphens(title[key]!)
    for (const d of thmDefs.values()) d.title = markAccentHyphens(d.title)
    if (fancy) for (const f of Object.keys(fancy.fields)) fancy.fields[f] = markAccentHyphens(fancy.fields[f])
  }
  // fancyhdr's \headwidth: the \textwidth when \ps@fancy first ran, the class's before geometry loaded (geometry sets it as it loads)
  if (fancy && fancyGeometry !== null && fancyGeometry !== geometryOptions.length) {
    if (fancyGeometry) throw new Unsupported("\\geometry after \\pagestyle{fancy}")
    fancy.headwidth = classTextwidth
  }
  if (thmDefs.size && !usesAmsthm) throw new Unsupported("\\newtheorem without amsthm")
  // (parskip.sty's patches of titlesec's \ttl@straight@ii and of amsthm's \deferred@thm@head)
  if (parskip && (titlesec || thmDefs.size)) throw new Unsupported(`parskip with ${titlesec ? "titlesec" : "amsthm's theorems"}`)
  let body = src.slice(begin + 16, end)
  // (what the class sets its own way, not modeled with these packages)
  if (isKoma(cls)) {
    // (geometry's \textwidth comes after \par@update set the + and * variants' \parfillskip from \linewidth)
    if (komaRelative && geometryOptions.length) throw new Unsupported("KOMA-Script's parskip= + or * variant with geometry")
    if (k.ints.twocolumn || k.ints.twoside) throw new Unsupported(`${cls} ${k.ints.twocolumn ? "in two columns" : "two-sided"}`)
    if ((scrlayer ? pagestyle !== "scrheadings" && pagestyle !== "empty" : pagestyle !== "plain" && pagestyle !== "empty")) throw new Unsupported(`\\pagestyle{${pagestyle}} in ${cls}`)
    if (scrlayer && (usesXcolor || stretch)) throw new Unsupported(`scrlayer-scrpage with ${usesXcolor ? "a color package" : "\\baselinestretch"}`)
    for (const p of ["hyperref", "fancyhdr", "natbib", "cleveref", "setspace", "parskip", "listings", "caption", "subcaption", "algorithm", "titlesec", "babel", "multicol", "tocbasic"]) if (new RegExp(`\\\\usepackage\\s*(?:\\[[^\\]]*\\])?\\s*\\{[^}]*\\b${p}\\b`).test(src.slice(0, begin))) throw new Unsupported(`${p} with ${cls}`)
  }
  if (amsTop) {
    const mk = body.search(/\\maketitle(?![A-Za-z])/); body = mk < 0 ? amsTopMatter(body, amsTop, true) : amsTopMatter(body.slice(0, mk), amsTop, true) + body.slice(mk)
    // amsart's ~ is \protect\nonbreakingspace: \unskip\nobreak\ \ignorespaces (the spaces on either side go)
    body = body.replace(/([^\s])[ \t]*(?:\n(?![ \t]*\n))?[ \t]*~[ \t]*(?:\n(?![ \t]*\n)[ \t]*)?/g, "$1~")
    if (k.ints.twocolumn) throw new Unsupported("amsart in two columns")
    // (what amsart sets its own way, not modeled with it)
    const pkgs = ["hyperref", "fancyhdr", "natbib", "cleveref", "setspace", "parskip", "listings", "caption", "subcaption", "algorithm", "titlesec", "babel", "multicol", "siunitx", "longtable"]
    for (const p of pkgs) if (new RegExp(`\\\\usepackage\\s*(?:\\[[^\\]]*\\])?\\s*\\{[^}]*\\b${p}\\b`).test(src.slice(0, begin))) throw new Unsupported(`${p} with amsart`)
  }
  // (amsart's \bibliographystyle sets \@biblabel: n. for amsplain, else [n])
  const bibAt = src.search(/\\begin\{thebibliography\}/)
  const amsplain = cls === "amsart" && [...src.slice(0, bibAt < 0 ? src.length : bibAt).matchAll(/^[^%\n]*\\bibliographystyle\{([^{}]*)\}/gm)].at(-1)?.[1].trim() === "amsplain"
  // \bibliographystyle and \bibliography between paragraphs: an \immediate\write to the .aux, and with no .bbl
  // nothing to \input; the .aux's \bibstyle lines are read back at \begin{document}
  body = body.replace(/(^|\n[ \t]*\n)((?:[ \t]*\\bibliography(?:style)?\{[^{}]*\}[ \t]*(?:\n|$))+)/g, (_, before: string, cmds: string) => {
    for (const m of cmds.matchAll(/\\bibliographystyle\{([^{}]*)\}/g)) bibstyles.push(m[1].trim())
    return before + cmds.replace(/[^\n]/g, "")
  })
  if (/\\bibliography(?:style)?\b/.test(body)) throw new Unsupported("\\bibliography in a paragraph")
  // natbib's \natexlab (\NAT@set@cites): its argument in author-year, nothing with numbers (the last run's)
  if (natbib) { const numbers = natbibStyle(natbib, bibstyles).numbers; body = body.replace(/\\natexlab\s*\{([^{}]*)\}/g, numbers ? "" : "$1") }
  if (setspace && /\\(?:singlespacing|onehalfspacing|doublespacing|setstretch|begin\{(?:spacing|singlespace\*?|onehalfspace|doublespace)\})/.test(body)) throw new Unsupported("setspace's spacing in the document")
  for (const [cmd, l, r] of paired) body = body.replace(new RegExp(`\\\\${cmd}(?![A-Za-z])`, "g"), () => `\\LXpaired{${l}}{${r}}`)
  for (const [cmd, name, star] of operators) body = body.replace(new RegExp(`\\\\${cmd}(?![A-Za-z])`, "g"), () => `\\operatorname${star ? "*" : ""}{${name}}`)
  // a theorem environment: \begin{LXtheorem}{name}
  for (const name of thmDefs.keys()) body = body.replace(new RegExp(`\\\\begin\\{${name}\\}`, "g"), `\\begin{LXtheorem}{${name}}`).replace(new RegExp(`\\\\end\\{${name}\\}`, "g"), "\\end{LXtheorem}")
  if (!usesAmsthm && /\\begin\{proof\}/.test(body)) throw new Unsupported("proof without amsthm")
  if (/\\begin\{algorithmic\}/.test(body.replace(/\\begin\{algorithm\}[^]*?\\end\{algorithm\}/g, ""))) throw new Unsupported("algorithmic outside an algorithm float")
  // (titlesec's and cleveref's own \@currentlabelname and \label with nameref's patches, untried without hyperref)
  if (nameref && !hyper && (titlesec || cleveref)) throw new Unsupported(`nameref with ${titlesec ? "titlesec" : "cleveref"}`)
  // (colortbl with color.sty alone, its \color's specials; siunitx's S columns in its templates)
  if (cite && natbib) throw new Unsupported("cite.sty with natbib") // (each defines \cite and \@citex: the last one loaded has them)
  if (colortbl && (!usesXcolor || usesSiunitx)) throw new Unsupported(`colortbl ${usesXcolor ? "with siunitx" : "without xcolor"}`)
  return { cls, option, k, titlepage: (cls === "report" || cls === "book") && !/\\documentclass\s*\[[^\]]*\bnotitlepage\b/.test(src), classTextwidth, medskipamount, lstBase, usesListings, usesUrl, usesMultirow, tabularx, longtable, multicol, colortbl, usesSiunitx, siOptions: siOpts, usesCaption, usesSubcaption, caption, columnTypes, usesXcolor, tikz, usesAmsthm, amsmath, mathPackages: { ...mathPackages, ...(usesArray ? { array: true } : {}) }, enumitem, hyper, geometry: geometryOptions.length ? geo : null, graphicsDriver: usesGraphicx || usesXcolor || usesSiunitx, usesGraphicx, hyperNotes, nameref: nameref || hyper, cleveref, crefOptions, crefNames, titlesec, titlesecHyperref, cite, natbib: natbib && natbibAt && { first: natbib.style, later: natbibStyle(natbib, bibstyles), hang: selectedFont(natbibAt.font).params[QUAD], sep: natbibAt.parskip ? parskipAtNatbib : addGlue(kClass.glue["list1itemsep@normalsize"], kClass.glue["list1parsep@normalsize"]) }, titlesecUnits: titlesec && ((f) => ({ em: f.params[QUAD], ex: f.params[X_HEIGHT] }))(selectedFont(titlesecFont)), t1, familydefault, booktabsFont: booktabsFont && ((r) => ({ name: r.name, at: r.size }))(selectedFont(booktabsFont)), thmDefs, colorDefs, pagestyle, markDefs, fancy, memoir, scrlayer, title, komaTitle, amsTop, amsplain, letterInfo, newCounters, counterFormats, counterWithin, algorithm, babel: bb, names: captions(bb, cls === "report" || cls === "book", captionAdds), captionAdds, body, hyperOpts, usesFloat, parskip }
}

/** braces balanced in s */
function balanced(s: string): boolean {
  let depth = 0
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\") { i++; continue }
    if (s[i] === "{") depth++
    else if (s[i] === "}" && --depth < 0) return false
  }
  return depth === 0
}
