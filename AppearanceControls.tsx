import { useState } from "react";
import { Palette, RotateCcw, Check, Sun, Moon, Eye, MoonStar } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  THEMES,
  THEME_CATEGORIES,
  selectTheme,
  selectMode,
  type Appearance,
  type AppearanceMode,
  type ThemeCategory,
} from "@/lib/appearance";
import { getThemeWallpaperUrl } from "@/lib/theme-wallpapers";
import { restoreAppearance, updateAppearance, useAppearance } from "@/hooks/use-appearance";

export function ComfortModeButton() {
  const preferences = useAppearance();
  const active = preferences.comfortMode;

  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      onClick={() => updateAppearance({ comfortMode: !active })}
      aria-label="Alternar conforto ocular"
      title={active ? "Desativar conforto ocular" : "Ativar conforto ocular"}
      aria-pressed={active}
    >
      <Eye className="size-4" />
      <span className="hidden sm:inline">Conforto ocular</span>
    </Button>
  );
}

export function MidnightModeButton() {
  const preferences = useAppearance();
  const active = preferences.midnightMode;

  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "secondary" : "ghost"}
      onClick={() => updateAppearance({ midnightMode: !active })}
      aria-label="Alternar modo madrugada"
      title={active ? "Desativar modo madrugada" : "Ativar modo madrugada"}
      aria-pressed={active}
    >
      <MoonStar className="size-4" />
      <span className="hidden sm:inline">Madrugada</span>
    </Button>
  );
}

const MODES: { id: AppearanceMode; label: string; icon: typeof Sun }[] = [
  { id: "original", label: "Original", icon: Palette },
  { id: "light", label: "Claro", icon: Sun },
  { id: "dark", label: "Escuro", icon: Moon },
];

export function AppearanceControls() {
  const [category, setCategory] = useState<ThemeCategory>("all");
  const preferences = useAppearance();
  const isComfort = preferences.comfortMode;
  const isMidnight = preferences.midnightMode;

  return (
    <div className="space-y-5">
      <section className="space-y-3 rounded-lg border border-border p-3">
        <div className="space-y-1">
          <div className="text-sm font-medium">Variação do tema</div>
          <p className="text-xs text-muted-foreground">
            Original mantém a arte e a proposta de cada estética. Claro e Escuro alteram a iluminação do cenário.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Modo de aparência">
          {MODES.map(({ id, label, icon: Icon }) => (
            <Button
              key={id}
              type="button"
              size="sm"
              variant={preferences.mode === id ? "secondary" : "outline"}
              aria-pressed={preferences.mode === id}
              onClick={() => updateAppearance(selectMode(preferences, id))}
              className="gap-1.5 px-2"
            >
              <Icon className="size-4" />
              {label}
            </Button>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Eye className="size-4" />
              <span>Conforto ocular</span>
            </div>
            <p className="max-w-sm text-xs text-muted-foreground">
              Suaviza discretamente as superfícies em qualquer horário, sem película âmbar sobre a imagem.
            </p>
          </div>
          <Switch
            checked={isComfort}
            onCheckedChange={(comfortMode) => updateAppearance({ comfortMode })}
            aria-label="Alternar conforto ocular"
          />
        </div>
        {isComfort && (
          <div className="space-y-2 border-t border-border/50 pt-3">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Suavização</span>
              <span>{preferences.comfortIntensity ?? 40}%</span>
            </div>
            <Slider
              aria-label="Intensidade do conforto ocular"
              min={10}
              max={90}
              step={5}
              value={[preferences.comfortIntensity ?? 40]}
              onValueChange={(values) => {
                const comfortIntensity = values[0];
                if (comfortIntensity !== undefined) updateAppearance({ comfortIntensity });
              }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-border/50 pt-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-medium">
              <MoonStar className="size-4" />
              <span>Madrugada</span>
            </div>
            <p className="max-w-sm text-xs text-muted-foreground">
              Escurece painéis e conversa e troca o cenário pela versão noturna, preservando a identidade do tema.
            </p>
          </div>
          <Switch
            checked={isMidnight}
            onCheckedChange={(midnightMode) => updateAppearance({ midnightMode })}
            aria-label="Alternar modo madrugada"
          />
        </div>
      </section>

      <div className="flex flex-wrap gap-1" role="group" aria-label="Categorias de temas">
        {THEME_CATEGORIES.map((item) => (
          <Button
            key={item.id}
            type="button"
            size="sm"
            variant={category === item.id ? "secondary" : "ghost"}
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
          >
            {item.name}
          </Button>
        ))}
      </div>

      <div
        className="grid max-h-96 grid-cols-2 gap-2 overflow-y-auto p-1 sm:grid-cols-3"
        aria-label="Temas"
      >
        {THEMES.filter((theme) => category === "all" || theme.category === category).map(
          (theme) => (
            <Button
              key={theme.id}
              variant="outline"
              type="button"
              aria-label={theme.name}
              aria-pressed={preferences.theme === theme.id}
              onClick={() => updateAppearance(selectTheme(preferences, theme.id))}
              className="theme-choice h-auto min-h-28 min-w-0 flex-col items-stretch gap-2 whitespace-normal p-2 text-left"
            >
              <span
                data-appearance={theme.id}
                data-mode={preferences.mode}
                className="theme-swatch relative flex h-16 items-center justify-between rounded border px-3"
                aria-hidden="true"
              >
                <img
                  src={getThemeWallpaperUrl(theme.id, preferences.mode, preferences.midnightMode)}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="pointer-events-none absolute inset-0 size-full object-cover"
                />
                <span className="relative z-10 text-xl drop-shadow-md">{theme.mark}</span>
                <span className="relative z-10 flex gap-1">
                  <span className="swatch-user h-4 w-7 rounded" />
                  <span className="swatch-assistant h-4 w-7 rounded" />
                </span>
              </span>
              <span className="flex items-center justify-between gap-1 text-xs leading-snug">
                {theme.name}
                {preferences.theme === theme.id && <Check className="size-3 shrink-0" />}
              </span>
            </Button>
          ),
        )}
      </div>

      <div className="space-y-2 border-y border-border py-4">
        <label className="flex items-center justify-between gap-3 text-sm">
          Temas comemorativos automáticos
          <Switch
            checked={preferences.automatic}
            onCheckedChange={(automatic) => updateAppearance({ automatic })}
            aria-label="Temas comemorativos automáticos"
          />
        </label>
        <p className="text-xs text-muted-foreground">
          Natal: dezembro · Halloween: 24–31/10 · Festa Junina: junho · Carnaval: sábado até
          quarta-feira de Cinzas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-2 text-sm">
          Fonte
          <Select
            value={preferences.font}
            onValueChange={(font) => updateAppearance({ font: font as Appearance["font"] })}
          >
            <SelectTrigger aria-label="Fonte">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                ["auto", "Do tema"],
                ["original", "Original"],
                ["pixel", "Pixel retrô"],
                ["serif", "Literária"],
                ["mono", "Máquina de escrever"],
              ].map(([id, name]) => (
                <SelectItem key={id} value={id ?? "auto"}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="space-y-2 text-sm">
          Balões
          <Select
            value={preferences.bubbles}
            onValueChange={(bubbles) =>
              updateAppearance({ bubbles: bubbles as Appearance["bubbles"] })
            }
          >
            <SelectTrigger aria-label="Balões">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                ["auto", "Do tema"],
                ["original", "Original"],
                ["rounded", "Arredondados"],
                ["pixel", "Janela pixel"],
                ["minimal", "Sem balão"],
              ].map(([id, name]) => (
                <SelectItem key={id} value={id ?? "auto"}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      <div className="space-y-3">
        <div className="flex justify-between text-sm">
          <span>Tamanho do texto</span>
          <span>{preferences.textSize} px</span>
        </div>
        <Slider
          aria-label="Tamanho do texto"
          min={14}
          max={22}
          step={1}
          value={[preferences.textSize]}
          onValueChange={(values) => {
            const textSize = values[0];
            if (textSize !== undefined) updateAppearance({ textSize });
          }}
        />
      </div>

      <div
        className="appearance-preview space-y-3 border-y border-border py-5"
        aria-label="Prévia da conversa"
      >
        <div className="chat-bubble chat-bubble-user ml-auto max-w-[85%] px-4 py-3">
          Que bom te encontrar por aqui! ♡
        </div>
        <div className="chat-bubble chat-bubble-assistant mr-auto max-w-[90%] px-4 py-3">
          Eu estava esperando por você.
        </div>
      </div>

      <Button type="button" variant="secondary" onClick={restoreAppearance} className="w-full">
        <RotateCcw className="size-4" /> Voltar ao original
      </Button>
    </div>
  );
}

export function AppearanceDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" aria-label="Aparência" title="Cores, fontes e balões">
          <Palette className="size-4" /> Aparência
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Aparência do Lumen</DialogTitle>
        </DialogHeader>
        <AppearanceControls />
      </DialogContent>
    </Dialog>
  );
}
