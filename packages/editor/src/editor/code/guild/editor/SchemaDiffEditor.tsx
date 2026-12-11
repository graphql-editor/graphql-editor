import * as React from "react";
import { DiffEditor, DiffEditorProps } from "@monaco-editor/react";
import {
  SchemaEditorApi,
  SchemaServicesOptions,
  useSchemaServices,
} from "./use-schema-services";

export type SchemaDiffEditorProps = SchemaServicesOptions &
  Omit<DiffEditorProps, "language"> & { libraries?: string };

export type SchemaDiffEditorApi = {
  original: SchemaEditorApi;
  modified: SchemaEditorApi;
};

function BaseSchemaDiffEditor(
  props: SchemaDiffEditorProps,
  ref: React.ForwardedRef<SchemaDiffEditorApi>
) {
  const originalSchemaService = useSchemaServices({
    ...props,
  });
  const modifiedSchemaService = useSchemaServices({
    ...props,
  });

  React.useImperativeHandle(
    ref,
    () => ({
      original: originalSchemaService.editorApi,
      modified: modifiedSchemaService.editorApi,
    }),
    [
      // The handle exposes ONLY the editorApi objects. They are fresh every
      // render (closing over the current editorRef/languageService), so the
      // handle re-assigns ref.current with the latest closures on every
      // render — churn-free (no subscription) and always current. The
      // editorRef/languageService deps are subsumed by them.
      originalSchemaService.editorApi,
      modifiedSchemaService.editorApi,
    ]
  );

  return (
    <DiffEditor
      height={"70vh"}
      {...props}
      beforeMount={(monaco) => {
        originalSchemaService.setMonaco(monaco);
        modifiedSchemaService.setMonaco(monaco);
        props.beforeMount && props.beforeMount(monaco);
      }}
      onMount={(editor, monaco) => {
        originalSchemaService.setEditor(editor.getOriginalEditor());
        modifiedSchemaService.setEditor(editor.getModifiedEditor());
        props.onMount && props.onMount(editor, monaco);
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
    />
  );
}

export const SchemaDiffEditor = React.forwardRef<
  SchemaDiffEditorApi,
  SchemaDiffEditorProps
>(BaseSchemaDiffEditor);
