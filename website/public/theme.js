const page = document.documentElement
page.dataset.theme =
  localStorage.getItem('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('#theme')
  toggle.onclick = () => {
    page.dataset.theme = page.dataset.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', page.dataset.theme)
  }
})
