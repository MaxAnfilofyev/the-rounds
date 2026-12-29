import { useLayoutEffect, useRef, type ComponentProps } from 'react'

export function ChatInput(props: ComponentProps<'textarea'>) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const field = ref.current!
    function fit() {
      field.style.height = 'auto'
      const border = field.offsetHeight - field.clientHeight
      field.style.height = (field.value ? field.scrollHeight + border : field.offsetHeight) + 'px'
    }
    fit()
    let width = field.offsetWidth
    const observer = new ResizeObserver(() => {
      if (width !== field.offsetWidth) {
        width = field.offsetWidth
        fit()
      }
    })
    observer.observe(field)
    return () => observer.disconnect()
  }, [props.value])

  return (
    <textarea
      {...props}
      ref={ref}
      rows={1}
      className={props.className + ' chat-input'}
      onKeyDown={(event) => {
        if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
        event.preventDefault()
        if (event.currentTarget.value.trim()) event.currentTarget.form?.requestSubmit()
      }}
    />
  )
}
