# Shopping Cart Insights

## Temporary Shopping Cart Data

Edit [src/data/dummy-data.json](src/data/dummy-data.json) to change pane values. Each of the nine panes has its own subsection. Keep its keys unchanged; attribute labels are defined separately in the UI.

- `generalInformation` contains the eight displayed General Information fields and the currency, arranged in two columns.
- `requesterDetails` contains `internalBusinessPartner` and `department`, displayed in two columns. Their initial values are samples.
- `currentApprovalStatus` supplies the Approval Process pane through `ongoingApprovalStep`. Its initial value is a sample.
- `supplierStatus` supplies Supplier Information through `supplier`, `supplierNumber`, and `isStrategicSupplier`. The initial values are samples; keep the supplier number as a string. Set `isStrategicSupplier` to the JSON boolean `true` for a light-green Yes or `false` for a burgundy No.
- `attachmentAnalysis` contains numeric `attachmentsNumber` and an `analysis` array of paragraphs. Each paragraph has a `content` array of text runs: `{ "text": "Example", "bold": true, "italic": true }`. The formatting flags are optional. React renders this structured rich text read-only; raw HTML is not supported. Both fields are stacked at full width, and the analysis area has a 96px minimum height that grows with its content.
- `catalogRecommendation` contains `userChoice` and `catalogOption`. Each has `source`, `item`, `supplier`, numeric `amount`, and `currency`. These supply the two headerless rows in Catalog availability. The sample user choice matches General Information and Supplier Information; keep these values aligned when editing the fixture. The catalog amount is green only when it is strictly lower and both currencies match; no currency conversion is performed.
- `splitExamination.months` contains exactly four records, ordered current month first, followed by the previous three months. Each has `supplier` and numeric `totalAmount` in EUR. Month labels follow the current calendar month automatically, including across year boundaries; sample amounts stay in their relative positions until updated. The footer sums all four amounts and stays bold without highlighting, regardless of its value. Monthly amounts strictly above EUR 20,000 have a yellow background; exactly EUR 20,000 is not highlighted.
- The remaining two pane subsections are empty placeholders for future data.

- Use `YYYY-MM-DD` for `creationDate` and `deliveryDate`; the page displays dates as `DD.MM.YYYY`.
- Use numbers for `totalAmount` and `numberOfItems`.
- Set `currency` to a three-letter currency code, such as `EUR`. It is displayed together with `totalAmount`, not as a separate attribute.
- Keep `companyCode`, `plant`, and `purchasingOrganization` as strings to preserve leading zeroes.
- Save the JSON while `npm run dev` is running to refresh the displayed values.

The page contains nine sections. Approval and supplier status share a row on desktop and stack on mobile. Only Request Additional Information is collapsible; its action is disabled pending backend integration. EasyRFQ Negotiation remains empty.

Run `npm run build` and `npm run lint` to validate changes.

## Vite Template Notes

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
