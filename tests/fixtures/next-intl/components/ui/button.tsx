export function Button(props: { children: React.ReactNode }) {
  return <button title="This should not be inventoried because ui primitives are skipped">{props.children}</button>;
}
