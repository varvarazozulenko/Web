import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router";
import { Heading } from "../../components/Heading";
import { QueryNotice } from "../../components/QueryNotice";
import { apiRequest } from "../../shared/api";

const SummarySchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  summary: z.string().nullish(),
});

const ArticleSchema = SummarySchema.extend({ body: z.string() });

export function Knowledge() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const articles = useQuery({
    queryKey: ["knowledge-articles"],
    queryFn: ({ signal }) => apiRequest("/knowledge/articles", z.array(SummarySchema), { signal }),
    retry: false,
  });

  const items = articles.data ?? [];
  const categories = [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "ru"));
  const needle = search.trim().toLocaleLowerCase("ru");
  const visible = items.filter((item) => (
    (!category || category === item.category) &&
    [item.title, item.category, item.summary].some((text) => text?.toLocaleLowerCase("ru").includes(needle))
  ));

  return (
    <>
      <Heading title="База инструкций" />
      <section className="panel feature-stack">
        <div className="feature-controls">
          <label className="field">
            <span className="field-label">Поиск по инструкциям</span>
            <input className="text-input" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label className="field">
            <span className="field-label">Категория</span>
            <select className="text-input" value={category} onChange={(event) => setCategory(event.target.value)}>
              <option value="">Все категории</option>
              {categories.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
        </div>
        <QueryNotice loading={articles.isLoading} error={articles.error} retry={() => void articles.refetch()} />
        {articles.isSuccess && visible.length === 0 && (
          <p className="hint">{items.length ? "По выбранным условиям ничего не найдено." : "Инструкций пока нет."}</p>
        )}
        {visible.length > 0 && (
          <ul className="feature-list">
            {visible.map((article) => (
              <li key={article.id}>
                <small className="hint">{article.category}</small>
                <Link className="article-link" to={`/knowledge/${encodeURIComponent(article.id)}`}>{article.title}</Link>
                {article.summary && <p className="hint">{article.summary}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export function Article() {
  const { articleId = "" } = useParams();
  const article = useQuery({
    queryKey: ["knowledge-article", articleId],
    queryFn: ({ signal }) => apiRequest(`/knowledge/articles/${encodeURIComponent(articleId)}`, ArticleSchema, { signal }),
    enabled: Boolean(articleId),
    retry: false,
  });

  return (
    <>
      <Heading title={article.data?.title ?? "Инструкция"} description={article.data?.category} />
      <div className="feature-stack">
        <div><Link className="text-action" to="/knowledge"><ArrowLeft size={17} aria-hidden="true" /> Все инструкции</Link></div>
        <QueryNotice loading={article.isLoading} error={article.error} retry={() => void article.refetch()} />
        {article.data && <article className="panel article-body">{article.data.body}</article>}
      </div>
    </>
  );
}
