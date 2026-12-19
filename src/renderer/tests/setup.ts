// happy-dom に未実装の <dialog> API を最小限で補う(コンポーネントは showModal/close を呼ぶ)。
if (typeof HTMLDialogElement !== 'undefined') {
  const proto = HTMLDialogElement.prototype
  if (!proto.showModal) {
    proto.showModal = function (this: HTMLDialogElement): void {
      this.setAttribute('open', '')
    }
  }
  if (!proto.close) {
    proto.close = function (this: HTMLDialogElement): void {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    }
  }
}
