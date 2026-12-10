'use client'

import { Fragment, useCallback, useState, type HTMLAttributes } from 'react'
import { CodeBlock } from '../../atoms/CodeBlock'

export interface CommandBoxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  command: string
  /** Retained for compatibility; commands share one flat treatment. */
  variant?: 'default' | 'primary'
  showCopyButton?: boolean
  /**
   * Soft-wrap at whitespace only (never inside flags or hyphenated tokens).
   * Continuation lines use a hanging indent from article CSS.
   */
  isWrapped?: boolean
  onCopy?: () => void
}

function splitShellTokens(command: string): string[] {
  return command.split(/(\s+)/)
}

function ShellWrappedCommand({
  command,
  showCopyButton,
  onCopy,
}: {
  command: string
  showCopyButton: boolean
  onCopy?: () => void
}) {
  const [copied, setCopied] = useState(false)

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(command)
      setCopied(true)
      onCopy?.()
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard can fail without permission; leave the visible command alone.
    }
  }, [command, onCopy])

  const parts = splitShellTokens(command)

  return (
    <div className="n3wth-code-block n3wth-shell-command" data-shell-wrap="">
      {showCopyButton ? (
        <button type="button" aria-label={copied ? 'Copied' : 'Copy command'} onClick={handleCopy}>
          {copied ? 'Copied' : 'Copy'}
        </button>
      ) : null}
      <pre>
        <code>
          {parts.map((part, index) =>
            part === '' ? null : /^\s+$/.test(part) ? (
              <Fragment key={`ws-${index}`}>{part}</Fragment>
            ) : (
              <span key={`tok-${index}`} className="n3wth-shell-token">
                {part}
              </span>
            ),
          )}
        </code>
      </pre>
    </div>
  )
}

export function CommandBox({
  command,
  variant = 'default',
  showCopyButton = true,
  isWrapped = false,
  onCopy,
  style,
  ...props
}: CommandBoxProps) {
  return (
    <div {...props} data-variant={variant} style={{ minWidth: 0, width: '100%', maxWidth: '100%', ...style }}>
      {isWrapped ? (
        <ShellWrappedCommand command={command} showCopyButton={showCopyButton} onCopy={onCopy} />
      ) : (
        <CodeBlock code={command} language="bash" showCopyButton={showCopyButton} onCopy={onCopy} />
      )}
    </div>
  )
}
