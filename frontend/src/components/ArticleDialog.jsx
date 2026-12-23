import { Modal } from '@shared/components';
import { formatDate } from '@shared/lib/format.js';

export function ArticleDialog({ article, onClose }) {
  return (
    <Modal eyebrow={`SKINCARE GUIDE · ${article.language.toUpperCase()}`} title={article.title} size="wide" onClose={onClose}>
      <div className="article-dialog">
        {article.excerpt && <p className="article-dialog-excerpt">{article.excerpt}</p>}
        <div className="article-dialog-body">{article.body}</div>
        <small className="article-dialog-date">{formatDate(article.published_at)}</small>
      </div>
    </Modal>
  );
}
