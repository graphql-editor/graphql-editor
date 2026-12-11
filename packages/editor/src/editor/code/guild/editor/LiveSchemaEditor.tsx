import React, { useEffect, useImperativeHandle } from "react";
import MonacoEditor, { EditorProps } from "@monaco-editor/react";
import type * as monaco from "monaco-editor";
import { EnrichedLanguageService } from "./EnrichedLanguageService";
import { GraphQLError, GraphQLSchema } from "graphql";
import {
  SchemaEditorApi,
  SchemaServicesOptions,
  useSchemaServices,
} from "./use-schema-services";
import { useTheme } from "@/state/containers";
import { theme as MonacoTheme } from "@/editor/code/monaco";

export type LiveSchemaEditorProps = SchemaServicesOptions & {
  onBlur?: (value: string) => void;
  onEditorMount?: (editor: monaco.editor.IStandaloneCodeEditor) => void;
  onLanguageServiceReady?: (languageService: EnrichedLanguageService) => void;
  onSchemaChange?: (schema: GraphQLSchema, sdl: string) => void;
  onSchemaError?: (
    errors: [GraphQLError],
    sdl: string,
    languageService: EnrichedLanguageService
  ) => void;
} & Omit<EditorProps, "language">;

export type LiveSchemaEditorApi = SchemaEditorApi & {
  receive: (e: monaco.editor.IModelContentChangedEvent) => void;
};

function BaseSchemaEditor(
  props: LiveSchemaEditorProps,
  ref: React.ForwardedRef<LiveSchemaEditorApi>
) {
  const {
    languageService,
    setMonaco,
    monacoRef,
    setEditor,
    editorApi,
    editorRef,
    setSchema,
    onValidate,
    receive,
  } = useSchemaServices({
    ...props,
  });
  // Destructured so effects can depend on plain identifiers instead of the
  // `props` bag (whose identity changes when ANY prop changes).
  const { onEditorMount, onLanguageServiceReady, onBlur } = props;
  const themeName = props.options?.theme;

  useEffect(() => {
    if (editorRef) {
      onEditorMount?.(editorRef);
      editorRef?.revealPositionInCenter({ column: 0, lineNumber: 0 });
    }
  }, [editorRef, onEditorMount]);

  const { theme } = useTheme();

  useImperativeHandle(ref, () => ({ ...editorApi, receive }), [
    receive,
    editorApi,
  ]);

  useEffect(() => {
    if (languageService && onLanguageServiceReady) {
      onLanguageServiceReady(languageService);
    }
  }, [languageService, onLanguageServiceReady]);

  const [onBlurHandler, setOnBlurSubscription] =
    React.useState<monaco.IDisposable>();

  useEffect(() => {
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
      keepCurrentModel
      onChange={(newValue, ev) => {
        props.onChange && props.onChange(newValue, ev);
        if (newValue) {
          onValidate();
          setSchema(newValue)
            .then((schema) => {
              if (schema) {
                props.onSchemaChange && props.onSchemaChange(schema, newValue);
              }
            })
            .catch((e: Error | GraphQLError) => {
              if (props.onSchemaError) {
                if (e instanceof GraphQLError) {
                  props.onSchemaError([e], newValue, languageService);
                } else {
                  props.onSchemaError(
                    [
                      new GraphQLError(
                        e.message,
                        undefined,
                        undefined,
                        undefined,
                        undefined,
                        e
                      ),
                    ],
                    newValue,
                    languageService
                  );
                }
              }
            });
        }
      }}
      options={{
        glyphMargin: true,
        lineNumbersMinChars: 2,
        fontSize: 11,
        minimap: {
          enabled: true,
          size: "fit",
        },
        ...(props.options || {}),
      }}
      language="graphql"
      defaultValue={props.schema?.code}
    />
  );
}

export const LiveSchemaEditor = React.forwardRef<
  LiveSchemaEditorApi,
  LiveSchemaEditorProps
>(BaseSchemaEditor);
