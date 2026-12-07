"use client";

import React, { useEffect, useState } from "react";
import toast, { Toaster } from "react-hot-toast";
import { getAdminProducts } from "@/libs/api/admin/adminProductApi";
import {
  deleteSocialPost,
  errorMessage,
  generateSocialPost,
  getMetaStatus,
  getSocialPosts,
  publishSocialPost,
  renderSocialPostImage,
  updateSocialPost,
  uploadSocialImage,
} from "@/libs/api/admin/adminSocialApi";
import type { Product } from "@/types/Product";
import type { MetaStatus, SocialPost, SocialTone } from "@/types/SocialPost";

const STATUS_STYLES: Record<string, string> = {
  borrador: "bg-gray-100 text-gray-700",
  publicado: "bg-green-100 text-green-700",
  error: "bg-red-100 text-red-700",
};

const hashtagsToText = (tags: string[] | null) => (tags ?? []).join(" ");
const textToHashtags = (text: string) =>
  text
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith("#") ? t : `#${t}`));

export default function AdminSocialPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [metaStatus, setMetaStatus] = useState<MetaStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const [productId, setProductId] = useState<number | "">("");
  const [tone, setTone] = useState<SocialTone>("profesional");
  const [extra, setExtra] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [prods, list, status] = await Promise.all([
          getAdminProducts(),
          getSocialPosts(),
          getMetaStatus(),
        ]);
        if (cancelled) return;
        setProducts(prods);
        setPosts(list);
        setMetaStatus(status);
      } catch (e) {
        if (!cancelled) toast.error(errorMessage(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const replacePost = (updated: SocialPost) =>
    setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));

  const handleGenerate = async () => {
    if (!productId) {
      toast.error("Selecciona un producto");
      return;
    }
    setGenerating(true);
    try {
      const post = await generateSocialPost({
        product_id: Number(productId),
        tone,
        extra_instructions: extra.trim() || undefined,
      });
      setPosts((prev) => [post, ...prev]);
      toast.success("Borrador generado. Revísalo antes de publicar.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="p-8 max-w-5xl">
      <Toaster position="top-right" />
      <h1 className="text-2xl font-semibold mb-1">Redes sociales</h1>
      <p className="text-sm text-gray-500 mb-6">
        La IA redacta el anuncio y tú lo revisas antes de publicar en Facebook e
        Instagram.
      </p>

      {metaStatus && <StatusBanner status={metaStatus} />}

      <section className="bg-white rounded-xl border border-gray-200 p-5 mb-8">
        <h2 className="font-semibold mb-4">Nuevo anuncio con IA</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <label className="text-sm">
            Producto
            <select
              className="mt-1 w-full border rounded-lg px-3 py-2"
              value={productId}
              onChange={(e) =>
                setProductId(e.target.value ? Number(e.target.value) : "")
              }
            >
              <option value="">Selecciona…</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Tono
            <select
              className="mt-1 w-full border rounded-lg px-3 py-2"
              value={tone}
              onChange={(e) => setTone(e.target.value as SocialTone)}
            >
              <option value="profesional">Profesional</option>
              <option value="cercano">Cercano</option>
              <option value="urgente">Urgente</option>
            </select>
          </label>
          <label className="text-sm">
            Indicaciones (opcional)
            <input
              className="mt-1 w-full border rounded-lg px-3 py-2"
              maxLength={300}
              placeholder="Ej: mencionar envíos a todo el Perú"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
            />
          </label>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="mt-4 bg-[#0d1f15] text-white px-5 py-2 rounded-lg disabled:opacity-60"
        >
          {generating ? "Generando…" : "Generar con IA"}
        </button>
      </section>

      <h2 className="font-semibold mb-4">Publicaciones</h2>
      {loading ? (
        <p className="text-gray-500">Cargando…</p>
      ) : posts.length === 0 ? (
        <p className="text-gray-500">Aún no hay publicaciones.</p>
      ) : (
        <div className="grid gap-5">
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              metaStatus={metaStatus}
              onChange={replacePost}
              onDelete={(id) =>
                setPosts((prev) => prev.filter((p) => p.id !== id))
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBanner({ status }: { status: MetaStatus }) {
  if (status.dry_run) {
    return (
      <div className="mb-6 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-sm px-4 py-3">
        Modo simulado: no se publicará nada real en Facebook ni Instagram.
      </div>
    );
  }
  const missing = [
    !status.facebook_configured && "Facebook",
    !status.instagram_configured && "Instagram",
  ].filter(Boolean);
  if (missing.length === 0) return null;
  return (
    <div className="mb-6 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3">
      Falta configurar en el servidor: {missing.join(" y ")}.
    </div>
  );
}

interface PostCardProps {
  post: SocialPost;
  metaStatus: MetaStatus | null;
  onChange: (post: SocialPost) => void;
  onDelete: (id: string) => void;
}

function PostCard({ post, metaStatus, onChange, onDelete }: PostCardProps) {
  const locked = post.facebook_published || post.instagram_published;
  const [title, setTitle] = useState(post.ai_title ?? "");
  const [description, setDescription] = useState(post.ai_description ?? "");
  const [hashtags, setHashtags] = useState(hashtagsToText(post.ai_hashtags));
  const [busy, setBusy] = useState(false);

  const save = async (imageUrl?: string) => {
    const updated = await updateSocialPost(post.id, {
      ai_title: title,
      ai_description: description,
      ai_hashtags: textToHashtags(hashtags),
      ...(imageUrl ? { image_url: imageUrl } : {}),
    });
    onChange(updated);
    return updated;
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleSave = () =>
    run(async () => {
      await save();
      toast.success("Cambios guardados");
    });

  const handleImage = (file: File | undefined) => {
    if (!file) return;
    run(async () => {
      const url = await uploadSocialImage(file);
      await save(url);
      toast.success("Imagen actualizada");
    });
  };

  const handleRenderImage = () =>
    run(async () => {
      const updated = await renderSocialPostImage(post.id);
      onChange(updated);
      toast.success("Afiche regenerado con los datos del producto");
    });

  const handlePublish = (facebook: boolean, instagram: boolean) =>
    run(async () => {
      if (!locked) await save();
      const updated = await publishSocialPost(post.id, { facebook, instagram });
      onChange(updated);
      if (updated.error_message) toast.error(updated.error_message);
      else toast.success("Publicado correctamente");
    });

  const handleDelete = () => {
    if (
      !confirm(
        "¿Eliminar esta publicación? No se borrará de Facebook ni Instagram.",
      )
    )
      return;
    run(async () => {
      await deleteSocialPost(post.id);
      onDelete(post.id);
    });
  };

  return (
    <article className="bg-white rounded-xl border border-gray-200 p-5 grid gap-4 md:grid-cols-[180px_1fr]">
      <div>
        {post.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.image_url}
            alt="Imagen del anuncio"
            className="w-full aspect-square object-cover rounded-lg"
          />
        ) : (
          <div className="w-full aspect-square rounded-lg bg-gray-100 grid place-items-center text-xs text-gray-500 text-center p-2">
            Sin imagen (Instagram la requiere)
          </div>
        )}
        {!locked && (
          <button
            onClick={handleRenderImage}
            disabled={busy}
            className="block mt-2 text-xs text-green-700 font-medium disabled:opacity-60"
          >
            Regenerar afiche
          </button>
        )}
        {!locked && (
          <label className="block mt-1 text-xs text-blue-700 cursor-pointer">
            Subir otra imagen
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={busy}
              onChange={(e) => handleImage(e.target.files?.[0])}
            />
          </label>
        )}
      </div>

      <div className="grid gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`text-xs px-2 py-1 rounded-full ${STATUS_STYLES[post.status]}`}
          >
            {post.status}
          </span>
          {post.facebook_published && (
            <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
              Facebook ✓
            </span>
          )}
          {post.instagram_published && (
            <span className="text-xs px-2 py-1 rounded-full bg-pink-100 text-pink-700">
              Instagram ✓
            </span>
          )}
        </div>

        <input
          className="border rounded-lg px-3 py-2 font-medium disabled:bg-gray-50"
          maxLength={80}
          value={title}
          disabled={locked || busy}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="border rounded-lg px-3 py-2 min-h-36 disabled:bg-gray-50"
          maxLength={1800}
          value={description}
          disabled={locked || busy}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input
          className="border rounded-lg px-3 py-2 text-sm text-blue-700 disabled:bg-gray-50"
          value={hashtags}
          disabled={locked || busy}
          onChange={(e) => setHashtags(e.target.value)}
        />

        {!locked && (
          <p className="text-xs text-gray-500">
            El afiche usa los datos del producto (nombre, marca, características
            y foto). El texto de arriba es el de la publicación.
          </p>
        )}

        {post.error_message && (
          <p className="text-sm text-red-600">{post.error_message}</p>
        )}

        <div className="flex gap-2 flex-wrap">
          {!locked && (
            <button
              onClick={handleSave}
              disabled={busy}
              className="border px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              Guardar
            </button>
          )}
          {!post.facebook_published && (
            <button
              onClick={() => handlePublish(true, false)}
              disabled={busy}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              Publicar en Facebook
            </button>
          )}
          {!post.instagram_published && (
            <button
              onClick={() => handlePublish(false, true)}
              disabled={busy || !post.image_url}
              className="bg-pink-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              Publicar en Instagram
            </button>
          )}
          {!post.facebook_published && !post.instagram_published && (
            <button
              onClick={() => handlePublish(true, true)}
              disabled={busy || !post.image_url}
              className="bg-[#0d1f15] text-white px-4 py-2 rounded-lg text-sm disabled:opacity-60"
            >
              Publicar en ambas
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={busy}
            className="ml-auto text-sm text-red-600 disabled:opacity-60"
          >
            Eliminar
          </button>
        </div>
        {busy && (
          <p className="text-xs text-gray-500">
            Procesando… Instagram puede tardar unos segundos.
          </p>
        )}
        {metaStatus?.dry_run && (
          <p className="text-xs text-amber-700">Modo simulado activo.</p>
        )}
      </div>
    </article>
  );
}
