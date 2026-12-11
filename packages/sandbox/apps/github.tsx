import React, { useState } from "react";
import { GraphQLEditor, PassedSchema } from "graphql-editor";
import { github as githubSchema } from "../schema/github";

export const github = () => {
  const [mySchema, setMySchema] = useState<PassedSchema>({
    code: githubSchema,
    libraries: "",
    source: "outside",
  });
  return (
    <div
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        alignSelf: "stretch",
        display: "flex",
        position: "relative",
      }}
    >
      <GraphQLEditor
        path="github"
        setSchema={(props) => {
          setMySchema(props);
        }}
        schema={mySchema}
        fontFamily="Times New Roman"
        fontFamilySans="Arial"
      />
    </div>
  );
};

github.description = "Github GraphQL API v4 full schema.";
