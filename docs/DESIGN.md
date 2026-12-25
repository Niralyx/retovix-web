# The look of Retovix: "The Counter"

Precise and warm: a tool for people who stand at a counter all day.

- **Jamun (`primary`), the deep wine-pink of the fruit, is for what you press and where you are.** One such button per screen, besides Sell in the menu. On panels that stay dark it is the light `accent`.
- **Ink (`foreground`) is for what you read and what is chosen:** a chosen option, a switch that is on. Greys lean towards the brand colour.
- **The paper receipt is our sign.** Bills, payments and the day's sales are white paper with dashed lines and a torn edge (`receipt-edge`), on the darker `counter`. Nothing else gets a torn edge.
- **Font:** Anek Latin, drawn in India. Money is large, `font-semibold tracking-tight tabular-nums`.
- **Shape:** corners of 4 px (`rounded-md`), 1 px lines, no shadows, no gradients.
- **Dark look:** own values in `dark.css`, never inverted. Panels that are dark in both looks use `ink` and `on-ink`.
- **Frame:** five parts in the top bar (Today, Sell, Stock, Customers, Reports), their pages as tabs. Settings comes last, for those who may open it. Phones have the five parts at the bottom. The menu at the top right has everything about the account, and the settings again for phones.
- **Lists:** `SplitView` with a `DetailsPane`. The details open beside the list from 1024 px on, and replace it on phones. The whole row is the link (`rowLink`), and the list keeps its search and page.
- **Reports:** the answer first in large type, then the chart, then the tables. One series, one colour: `primary`. A chart never replaces its table.
- **Loading:** the frame of the page stays. `ActivityLine` at the top edge shows that the next page or any data is on its way; `SectionLoader`, a barcode that is being read, stands where the data will appear; `Spinner`, its small form, is for buttons and fields. All come after a short wait, so quick answers show none. Data that is asked for again and again has `meta: { quiet: true }`.
- **Toasts:** Sonner behind our `toast`, below the top bar, on `ink` in both looks. The line below runs out with the time; errors stay until they are closed. Import `toast` from `components/ui/toast`, never from `sonner`.
- No side menu, no floating boxes, no icons in coloured circles, no row of equal number cards.

## Forms

- `PageBar` on top, `FormBody` with `FormSection`s, `FormFooter` below. Labels above the fields, two columns with `FormGrid`; `fullRow` for a wide field.
- Fields that few people need go into `MoreFields`: folded, with a line that says what is inside. An error opens it.
- Beside the form stands what it makes, on the counter colour: `preview` of `FormBody` with `Preview`, and `Slip` for everything that is printed. Phones show only the form.

## Outside the shop

- Sign-in, signup, invitations and full-page errors: `ShopBackdrop` (`public/images/shop-night.svg`) on `bg-ink`, the form in a `PrintedCard`.
- My organizations and plan: `OrganizationPageFrame` with its title in the shop picture.

## The other projects

`admin` and `public-site` have copies of the colours, font, logo, `Slip`, `PrintedCard` and `ShopBackdrop`. Change them here first, then copy them.
- The console shows the plan of a shop as a bill, and what shops will read beside a version.
- The public site starts with a counter to try. Its items are examples and are named as such.
