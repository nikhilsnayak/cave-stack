import * as stylex from '@stylexjs/stylex';

import { colors, fonts } from './Tokens.stylex.ts';

const styles = stylex.create({
  page: {
    color: colors.ink,
    backgroundColor: colors.page,
    fontFamily: fonts.sans,
    lineHeight: 1.5,
  },
});

document.body.className = stylex.attrs(styles.page).class ?? '';
