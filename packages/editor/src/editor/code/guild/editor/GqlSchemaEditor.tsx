import React, { useEffect, useImperativeHandle } from "react";
import MonacoEditor, { EditorProps } from "@monaco-editor/react";
import type * as monaco from "monaco-editor";
import { EnrichedLanguageService } from "./EnrichedLanguageService";
import { GraphQLError, GraphQLSchema } from "graphql";
import { SchemaEditorApi, SchemaServicesOptions } from "./use-schema-services";
import { useTheme } from "@/state/containers";
import { theme as MonacoTheme } from "@/editor/code/monaco";
import { useGqlServices } from "@/editor/code/guild/editor/use-gql-services";

export type GqlSchemaEditorProps = SchemaServicesOptions & {
  onBlur?: (value: string) => void;
  onLanguageServiceReady?: (languageService: EnrichedLanguageService) => void;
  onSchemaChange?: (schema: GraphQLSchema, sdl: string) => void;
  onSchemaError?: (
    errors: [GraphQLError],
    sdl: string,
    languageService: EnrichedLanguageService
  ) => void;
} & Omit<EditorProps, "language"> & {
    gql?: string;
    setGql: (gql: string) => void;
  };

function BaseGqlEditor(
  props: GqlSchemaEditorProps,
  ref: React.ForwardedRef<SchemaEditorApi>
) {
  const {
    languageService,
    setMonaco,
    monacoRef,
    setEditor,
    editorRef,
    onValidate,
    editorApi,
  } = useGqlServices(props);
  // Destructured so effects can depend on plain identifiers instead of the
  // `props` bag (whose identity changes when ANY prop changes).
  const { onLanguageServiceReady, onBlur } = props;
  const themeName = props.options?.theme;

  useImperativeHandle(ref, () => editorApi, [editorApi]);

  useEffect(() => {
    if (editorRef)
      editorRef?.revealPositionInCenter({ column: 0, lineNumber: 0 });
  }, [editorRef]);

  const { theme } = useTheme();

  React.useEffect(() => {
    if (languageService && onLanguageServiceReady) {
      onLanguageServiceReady(languageService);
    }
  }, [languageService, onLanguageServiceReady]);

  const [onBlurHandler, setOnBlurSubscription] =
    React.useState<monaco.IDisposable>();

  React.useEffect(() => {
    if (editorRef && onBlur) {
      onBlurHandler?.dispose();

      const subscription = editorRef.onDidBlurEditorText(() => {
        onBlur(editorRef.getValue() || "");
      });

      setOnBlurSubscription(subscription);
    }
    // reason: onBlurHandler is intentionally omitted — it holds the
    // subscription this effect creates; adding it would make the effect
    // dispose the subscription it just created and re-subscribe on every
    // run (an infinite dispose/subscribe cycle).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onBlur, editorRef]);

  useEffect(() => {
    if (theme && themeName) {
      monacoRef?.editor.defineTheme(themeName, MonacoTheme(theme));
    }
  }, [theme, monacoRef, themeName]);
  return (
    <MonacoEditor
      height={"auto"}
      {...props}
      beforeMount={(monaco) => {
        setMonaco(monaco);
        props.beforeMount && props.beforeMount(monaco);
      }}
      onMount={(editor, monaco) => {
        setEditor(editor);
        props.onMount && props.onMount(editor, monaco);
      }}
      onValidate={onValidate}
      onChange={(newValue, ev) => {
        props.onChange && props.onChange(newValue, ev);
        if (newValue) {
          props.setGql(newValue);
        }
      }}
      options={{
        glyphMargin: true,
        lineNumbersMinChars: 2,
        minimap: {
          enabled: true,
          size: "fit",
        },
        ...(props.options || {}),
      }}
      language="graphql"
      value={props.gql}
    />
  );
}

export const GqlSchemaEditor = React.forwardRef<
  SchemaEditorApi,
  GqlSchemaEditorProps
>(BaseGqlEditor);
