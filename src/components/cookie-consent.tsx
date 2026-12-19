import { useEffect, useRef, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

export function CookieConsent() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const policy = pathname === "/politica-de-privacidad" || pathname === "/politica-de-cookies";
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const [gpc, setGpc] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const refresh = () => { void needsAnswer(["analytics", "advertising"]).then(setOpen); };
    const edit = () => {
      setAnalytics(readChoice("analytics") === "granted");
      setAdvertising(readChoice("advertising") === "granted");
      setGpc((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
      setSettings(true); setOpen(true);
    };
    refresh();
    window.addEventListener("cookie-settings", edit);
    const off = onConsentChange(refresh);
    return () => { off(); window.removeEventListener("cookie-settings", edit); };
  }, []);
  useEffect(() => {
    const content = document.getElementById("site-content");
    if (!content || !open || policy) return;
    content.inert = true;
    return () => { content.inert = false; };
  }, [open, policy]);
  useEffect(() => {
    if (!open || !policy || !panel.current) return;
    const element = panel.current;
    const resize = () => { document.body.style.paddingBottom = `${element.offsetHeight + 16}px`; };
    resize(); const observer = new ResizeObserver(resize); observer.observe(element);
    return () => { observer.disconnect(); document.body.style.paddingBottom = ""; };
  }, [open, policy, settings]);
  function save(a: boolean, ad: boolean) {
    saveChoices({ analytics: a ? "granted" : "denied", advertising: ad ? "granted" : "denied" });
    setOpen(false); setSettings(false);
  }
  return <Dialog.Root open={open} modal={!policy}>
    <Dialog.Portal>
      {!policy && <Dialog.Overlay className="fixed inset-0 z-[80] bg-foreground/60 backdrop-blur-sm" />}
      <Dialog.Content ref={panel} onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()} className={`glass-panel fixed z-[81] max-h-[90dvh] overflow-y-auto rounded-lg p-6 ${policy ? "bottom-2 left-1/2 w-[calc(100%-1rem)] max-w-2xl -translate-x-1/2" : "left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2"}`}>
        <Dialog.Title className="flex items-center gap-2 font-display text-2xl font-bold"><Cookie className="size-6 text-primary" />{settings ? "Preferencias de cookies" : "Tu privacidad"}</Dialog.Title>
        <Dialog.Description className="mt-3 text-sm text-muted-foreground">Contamos visitas sin identificarte. Si aceptas, también medimos los clics. Las estadísticas de Google y la publicidad de Google utilizan cookies. Esto nos ayuda a mejorar el sitio y medir nuestra publicidad.</Dialog.Description>
        <Link to="/politica-de-privacidad" className="mt-3 inline-block text-sm font-semibold text-primary underline">Política de privacidad</Link>
        {settings && <div className="my-4 divide-y divide-border text-sm">
          <div className="flex justify-between py-3"><span>Necesarias</span><span className="text-muted-foreground">Siempre activas</span></div>
          {gpc && <p className="py-3 text-muted-foreground">La señal de privacidad de tu navegador se aplica: estadísticas y publicidad están desactivadas.</p>}
          <label className="flex items-center justify-between gap-4 py-3"><span>Estadísticas, proporcionadas por Lovable y Google</span><Switch checked={analytics && !gpc} onCheckedChange={setAnalytics} disabled={gpc} /></label>
          <label className="flex items-center justify-between gap-4 py-3"><span>Publicidad, proporcionada por Google</span><Switch checked={advertising && !gpc} onCheckedChange={setAdvertising} disabled={gpc} /></label>
        </div>}
        {settings ? <Button className="mt-4 w-full" onClick={() => save(analytics && !gpc, advertising && !gpc)}>Guardar preferencias</Button> : <>
          <div className="mt-5 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => save(false, false)}>Rechazar todo</Button><Button variant="outline" onClick={() => save(true, true)}>Aceptar todo</Button></div>
          <Button variant="ghost" className="mt-2 w-full" onClick={() => { setAnalytics(readChoice("analytics") === "granted"); setAdvertising(readChoice("advertising") === "granted"); setSettings(true); }}>Configurar cookies</Button>
        </>}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
