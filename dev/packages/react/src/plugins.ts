import type { ComponentType, ReactNode } from 'react';
import type { BlockDefinition, Document } from '@conexys/content-builder-schema';
import type { Editor } from '@conexys/content-builder-core';
import type { DomSelection } from '@conexys/content-builder-dom';
import type { BlockComponent } from './ContentBuilder';

export interface PluginActionContext {
  editor: Editor;
  document: Document;
  selection: DomSelection | null;
}

/** Acción de plugin mostrada en la toolbar contextual del editor. */
export interface PluginAction {
  id: string;
  label: string;
  title?: string;
  icon?: ReactNode;
  isEnabled?: (context: PluginActionContext) => boolean;
  run: (context: PluginActionContext) => void;
}

/** Definición de plugin: bloques, componentes y acciones registrables. */
export interface PluginDefinition {
  id: string;
  blocks?: readonly BlockDefinition<unknown>[];
  components?: Readonly<Record<string, BlockComponent>>;
  actions?: readonly PluginAction[];
}

/** Helper para declarar un plugin con tipado. */
export function definePlugin(plugin: PluginDefinition): PluginDefinition {
  return plugin;
}

/**
 * Registro de plugins. Se puede usar una instancia propia (prop `plugins` o
 * `pluginRegistry`) o el registro global mediante `registerBlock`/`registerAction`.
 */
export class PluginRegistry {
  readonly #blocks = new Map<string, BlockDefinition<unknown>>();
  readonly #components = new Map<string, BlockComponent>();
  readonly #actions = new Map<string, PluginAction>();

  registerBlock(definition: BlockDefinition<unknown>, component?: BlockComponent): this {
    if (this.#blocks.has(definition.type)) {
      throw new Error(`El bloque de plugin "${definition.type}" ya está registrado`);
    }
    this.#blocks.set(definition.type, definition);
    if (component) this.#components.set(definition.type, component);
    return this;
  }

  registerComponent(type: string, component: ComponentType<never> | BlockComponent): this {
    this.#components.set(type, component as BlockComponent);
    return this;
  }

  registerAction(action: PluginAction): this {
    if (this.#actions.has(action.id)) {
      throw new Error(`La acción de plugin "${action.id}" ya está registrada`);
    }
    this.#actions.set(action.id, action);
    return this;
  }

  apply(plugin: PluginDefinition): this {
    for (const definition of plugin.blocks ?? []) this.registerBlock(definition);
    for (const [type, component] of Object.entries(plugin.components ?? {})) {
      this.#components.set(type, component);
    }
    for (const action of plugin.actions ?? []) this.registerAction(action);
    return this;
  }

  get blocks(): readonly BlockDefinition<unknown>[] {
    return [...this.#blocks.values()];
  }

  get components(): Readonly<Record<string, BlockComponent>> {
    return Object.fromEntries(this.#components.entries());
  }

  get actions(): readonly PluginAction[] {
    return [...this.#actions.values()];
  }

  clear(): void {
    this.#blocks.clear();
    this.#components.clear();
    this.#actions.clear();
  }
}

/** Registro global usado por `registerBlock`, `registerAction` y `<ContentBuilder />`. */
export const defaultPluginRegistry = new PluginRegistry();

/** Registra un bloque (y opcionalmente su componente React) en el registro global. */
export function registerBlock(definition: BlockDefinition<unknown>, component?: BlockComponent): void {
  defaultPluginRegistry.registerBlock(definition, component);
}

/** Registra una acción de toolbar en el registro global. */
export function registerAction(action: PluginAction): void {
  defaultPluginRegistry.registerAction(action);
}

/** Aplica un `PluginDefinition` al registro global. */
export function registerPlugin(plugin: PluginDefinition): void {
  defaultPluginRegistry.apply(plugin);
}

/** Vacía el registro global de plugins (útil en tests/remontajes). */
export function resetPlugins(): void {
  defaultPluginRegistry.clear();
}
