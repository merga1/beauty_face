export function BrandLogo({ inverse = false, href = '#top', className = '', onClick }) {
  const classes = `bf-logo ${inverse ? 'bf-logo--inverse' : ''} ${className}`.trim();
  const content = (
    <>
      <span className="bf-logo-mark" aria-hidden="true"><span /></span>
      <span>beauty<span className="bf-logo-light">face</span></span>
    </>
  );

  if (href) {
    return (
      <a className={classes} href={href} aria-label="Beauty Face home" onClick={onClick}>
        {content}
      </a>
    );
  }
  return <div className={classes}>{content}</div>;
}
