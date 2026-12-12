### 5.2.0

- [x] Fixed method `getTabByTitle()` in `page-control`, added prop `hasMenu: $el.attr("data-menu") !== "false"` to method `createStruct()` (issues 2007, 2008)
- [x] Updated `flex.less` - added new align classes without `flex-` prefix (`align-center`, `justify-center`, ...), align classes with prefix `flex-` are deprecated
- [x] Added `val()` method to `textarea` component for getting and setting value programmatically
- [x] Fixed issue with `input-mask` component where pasted text did not respect editable start position
- [x] Changed Model library to Reactive
