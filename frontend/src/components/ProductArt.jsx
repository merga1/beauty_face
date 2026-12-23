export function ProductArt({ category, index = 0 }) {
  const style = ['art-lilac', 'art-peach', 'art-sage', 'art-sun', 'art-rose'][index % 5];
  const type = category?.toLowerCase().includes('hair') ? 'jar' : index % 3 === 0 ? 'tube' : 'bottle';
  return (
    <div className={`product-art ${style}`} aria-hidden="true">
      <span className="art-orbit orbit-one" />
      <span className="art-orbit orbit-two" />
      <div className={`package-shape ${type}`}>
        <div className="package-cap" />
        <div className="package-label"><i /><i /><i /></div>
      </div>
      <span className="art-leaf leaf-one">✳</span>
      <span className="art-leaf leaf-two">✦</span>
    </div>
  );
}
