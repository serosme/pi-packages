import type { AgentToolResult, Theme, ToolRenderResultOptions } from '@earendil-works/pi-coding-agent'
import type { Component } from '@earendil-works/pi-tui'
import type { QuestionnaireResult, QuestionParams } from './schema.ts'
import { Container, truncateToWidth } from '@earendil-works/pi-tui'
import { S } from './symbols.ts'

/** Rows laid out at render time so wrapping follows the terminal width. */
class WidthLines implements Component {
  private readonly layout: (width: number) => string[]

  constructor(layout: (width: number) => string[]) {
    this.layout = layout
  }

  render(width: number): string[] {
    return this.layout(width)
  }

  invalidate(): void {}
}

/**
 * The questions as recorded. A replayed session can hand the renderer the raw
 * arguments, where `questions` may still be a JSON string (#353 upstream); draw
 * nothing rather than throw out of the render path.
 */
function recordedQuestions(args: QuestionParams | undefined): QuestionParams['questions'] {
  const questions = (args as { questions?: unknown } | undefined)?.questions
  return Array.isArray(questions)
    ? questions as QuestionParams['questions']
    : []
}

/** `[Ask] Auth method | Library`: headers name the questions. */
export function renderAskCall(args: QuestionParams | undefined, theme: Theme): Component {
  const headers = recordedQuestions(args).map(question => question?.header).filter(Boolean)
  const title = theme.fg('toolTitle', theme.bold('[Ask]'))
  const text = headers.length > 0
    ? `${title} ${theme.fg('accent', headers.join(` ${S.separator} `))}`
    : title
  return new WidthLines(width => [
    truncateToWidth(text, width, S.ellipsis),
  ])
}

/**
 * Nothing after the ask row: the `Ask | Header` line and the dialog itself are
 * the whole transcript footprint. Answers only reach the model.
 */
export function renderAskResult(
  _result: AgentToolResult<QuestionnaireResult>,
  _options: ToolRenderResultOptions,
  _theme: Theme,
  _context: { args?: QuestionParams },
): Component {
  return new Container()
}
