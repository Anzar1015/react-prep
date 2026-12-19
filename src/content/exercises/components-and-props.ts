import type { ExerciseContent } from '../exerciseContent';

export const content: ExerciseContent = {
  brief: `A component is a function that returns JSX. Its name starts with a capital letter, which is how React tells \`<ProductCard />\` apart from a plain HTML tag like \`<p>\`.

Data goes into a component as **props**. React collects every attribute you write into one object and passes it as the first argument:

\`\`\`jsx
function Greeting({ name, excited }) {
  return <p>Hello, {name}{excited ? '!' : '.'}</p>;
}

<Greeting name="Ana" excited />
\`\`\`

Destructuring \`{ name, excited }\` in the parameter list is the usual style. A prop written without a value, like \`excited\`, is \`true\`.

## Your task

Write a \`ProductCard\` component and use it three times.

1. It renders an \`<article className="card">\` with the \`name\` in an \`<h2>\`.
2. A \`<p className="price">\` shows \`Price: 24.50\`, always with two decimal places. Numbers have a \`toFixed(2)\` method.
3. A \`<p className="stock">\` says \`In stock\` or \`Sold out\`, depending on an \`inStock\` prop.
4. Show the three products listed in the comments inside \`App\`.`,

  starter: `// 1. Write the ProductCard component here.

function App() {
  return (
    <main>
      {/* 2. Show three cards:
          Desk lamp, price 24.5, in stock
          Notebook, price 3.2, in stock
          Headphones, price 89, sold out */}
    </main>
  );
}
`,

  solution: `function ProductCard({ name, price, inStock }) {
  return (
    <article className="card">
      <h2>{name}</h2>
      <p className="price">Price: {price.toFixed(2)}</p>
      <p className="stock">{inStock ? 'In stock' : 'Sold out'}</p>
    </article>
  );
}

function App() {
  return (
    <main>
      <ProductCard name="Desk lamp" price={24.5} inStock />
      <ProductCard name="Notebook" price={3.2} inStock />
      <ProductCard name="Headphones" price={89} inStock={false} />
    </main>
  );
}
`,

  hints: [
    'Start with `function ProductCard({ name, price, inStock }) { return <article className="card">…</article>; }`.',
    'Numbers in props go in curly braces: `price={24.5}`. In quotes, `price="24.5"` would be a string, and strings have no `toFixed`.',
    "Choose the stock text with a ternary: `{inStock ? 'In stock' : 'Sold out'}`. Pass `inStock={false}` for the headphones.",
  ],

  tests: [
    {
      name: 'Shows three cards',
      run: `expect($$('article.card').length, 'Render three <article className="card"> elements').toBe(3);`,
    },
    {
      name: 'Each card shows its name in an <h2>',
      run: `expect($$('article.card h2').map((h) => h.textContent)).toEqual(['Desk lamp', 'Notebook', 'Headphones']);`,
    },
    {
      name: 'Prices have two decimal places',
      run: `expect($$('.price').map((p) => p.textContent)).toEqual(['Price: 24.50', 'Price: 3.20', 'Price: 89.00']);`,
    },
    {
      name: 'Says whether each product is in stock',
      run: `expect($$('.stock').map((p) => p.textContent)).toEqual(['In stock', 'In stock', 'Sold out']);`,
    },
  ],
};
