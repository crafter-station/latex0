// The packages whose effect the pipeline already has load silently, with the options each accepts (#71)
import "../tools/data"
import { describe, expect, test } from "bun:test"
import { document } from "./document"
import { readPreamble } from "./preamble"
import { Unsupported } from "./unsupported"

const doc = (pkg: string) => `\\documentclass{article}\n${pkg}\n\\begin{document}x\\end{document}`

describe("no-op packages", () => {
  // loading one changes nothing: the preamble reads exactly as without it
  const baseline = readPreamble(doc(""))
  for (const pkg of [
    String.raw`\usepackage[utf8]{inputenc}`,
    String.raw`\usepackage{inputenc}`,
    String.raw`\usepackage{fontenc}`,
    String.raw`\usepackage{latexsym}`,
    String.raw`\usepackage{fixltx2e}`,
    String.raw`\usepackage{etex}`,
    String.raw`\usepackage{textcomp}`,
  ]) {
    test(pkg, () => {
      expect(readPreamble(doc(pkg))).toEqual(baseline)
    })
  }

  // the options each accepts are listed, and anything else is rejected rather than silently swallowed
  for (const pkg of [
    String.raw`\usepackage[euro]{textcomp}`,
    String.raw`\usepackage[full]{textcomp}`,
    String.raw`\usepackage[foo]{latexsym}`,
    String.raw`\usepackage[foo]{fixltx2e}`,
    String.raw`\usepackage[foo]{etex}`,
    String.raw`\usepackage[OT1]{fontenc}`,
  ]) {
    test(`${pkg} is unsupported`, () => {
      expect(() => readPreamble(doc(pkg))).toThrow(Unsupported)
    })
  }

  // inherited prototype keys are not packages: they must fail as unsupported instead of matching the allowlist
  for (const pkg of [
    String.raw`\usepackage{constructor}`,
    String.raw`\usepackage[foo]{constructor}`,
    String.raw`\usepackage{__proto__}`,
    String.raw`\usepackage[foo]{toString}`,
  ]) {
    test(`${pkg} is unsupported`, () => {
      expect(() => readPreamble(doc(pkg))).toThrow(Unsupported)
    })
  }

  // not no-ops: loud failure rather than silently different output
  for (const pkg of [
    String.raw`\usepackage{microtype}`,
    String.raw`\usepackage[protrusion=true]{microtype}`,
    String.raw`\usepackage[expansion=false]{microtype}`,
  ]) {
    test(`${pkg} is unsupported`, () => {
      expect(() => readPreamble(doc(pkg))).toThrow(Unsupported)
    })
  }
})

describe("inputenc encodings", () => {
  // the pipeline reads the source as UTF-8: its options must say so, and another encoding would be misdecoded
  const baseline = readPreamble(doc(""))
  for (const pkg of [
    String.raw`\usepackage{inputenc}`,
    String.raw`\usepackage[utf8]{inputenc}`,
  ]) {
    test(`${pkg} loads silently`, () => {
      expect(readPreamble(doc(pkg))).toEqual(baseline)
    })
  }
  for (const pkg of [
    String.raw`\usepackage[latin1]{inputenc}`,
    String.raw`\usepackage[latin9]{inputenc}`,
    String.raw`\usepackage[ansinew]{inputenc}`,
    String.raw`\usepackage[utf8x]{inputenc}`,
    String.raw`\usepackage[latin1,utf8]{inputenc}`,
  ]) {
    test(`${pkg} is unsupported`, () => {
      expect(() => readPreamble(doc(pkg))).toThrow(Unsupported)
    })
  }
})

describe("glyphs the no-op packages affect", () => {
  const trace = (pkg: string, body: string) =>
    document(`\\documentclass{article}\n${pkg}\n\\begin{document}${body}\\end{document}`).trace
  // textcomp's symbols: the pipeline already draws them, so loading textcomp must not move them
  const symbols = String.raw`Degree \textdegree{}, bullet \textbullet{}, section \textsection{}, paragraph \textparagraph{}, copyright \textcopyright{}, registered \textregistered{}, yen \textyen{}, per thousand \textperthousand.\par`
  test("textcomp's symbols are laid out as without it", () => {
    expect(trace(String.raw`\usepackage{textcomp}`, symbols)).toEqual(trace("", symbols))
  })

  // the source's own UTF-8, which inputenc[utf8] declares: accented letters as the engine reads them
  const utf8 = "Caf\u00e9, ni\u00f1o, \u00fcber, \u00e5ngstr\u00f6m, \u00e7a va.\n"
  test("inputenc[utf8] lays out UTF-8 text as without it", () => {
    expect(trace(String.raw`\usepackage[utf8]{inputenc}`, utf8)).toEqual(trace("", utf8))
  })

  // etex, latexsym, fixltx2e and inputenc change nothing in the layout of plain text
  const text = "The quick brown fox jumps over the lazy dog and runs on through the long grass by the river.\n"
  for (const pkg of [
    String.raw`\usepackage{latexsym}`,
    String.raw`\usepackage{fixltx2e}`,
    String.raw`\usepackage{etex}`,
  ]) {
    test(`${pkg} leaves the page as without it`, () => {
      expect(trace(pkg, text)).toEqual(trace("", text))
    })
  }
})
