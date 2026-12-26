import { expect, it } from 'vitest'
import { barItems } from './api'

type Tree = Parameters<typeof barItems>[0]

it('mengambil isi bookmarks bar saja, termasuk folder', () => {
  const tree = [
    {
      id: '0',
      children: [
        {
          id: '1',
          children: [
            { id: '5', title: 'Work', children: [{ id: '6', title: 'Mail', url: 'https://mail.test/' }] },
            { id: '7', title: '', url: 'https://github.com/x' },
            { id: '8', title: 'Script', url: 'javascript:alert(1)' },
          ],
        },
        { id: '2', children: [{ id: '9', title: 'Other', url: 'https://other.test/' }] },
      ],
    },
  ] as unknown as Tree
  const items = barItems(tree)
  expect(items.map((item) => item.title)).toEqual(['Work', 'github.com'])
  expect(items[0].children[0].title).toBe('Mail')
})

it('menggabungkan bar akun dan bar perangkat', () => {
  const bar = (id: string, title: string) => ({
    id,
    folderType: 'bookmarks-bar',
    children: [{ id: `${id}a`, title, url: 'https://a.test/' }],
  })
  const tree = [{ id: '0', children: [bar('1', 'A'), bar('40', 'B')] }] as unknown as Tree
  expect(barItems(tree).map((item) => item.title)).toEqual(['A', 'B'])
})
