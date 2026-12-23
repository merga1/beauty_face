import { BrandLogo } from '@shared/components';

export function Footer({ supportPhone, guideLanguage, onLanguageChange }) {
  return (
    <footer className="site-footer">
      <div className="footer-inner content-width">
        <div className="footer-top">
          <BrandLogo />
          <p className="footer-tagline">Everyday care, with a little more understanding.</p>
          <div className="footer-links">
            {supportPhone && (
              <a className="footer-link" href={`tel:${supportPhone}`}>Support {supportPhone}</a>
            )}
            <a className="footer-link" href="#top">Back to top ↑</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Beauty Face · Ethiopia</span>
          <span>Care information is educational and not a diagnosis.</span>
          <label className="footer-language">
            <span>Guide language</span>
            <select
              aria-label="Guide language"
              value={guideLanguage}
              onChange={(event) => onLanguageChange(event.target.value)}
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromoo</option>
              <option value="ti">ትግርኛ</option>
            </select>
          </label>
        </div>
      </div>
    </footer>
  );
}
