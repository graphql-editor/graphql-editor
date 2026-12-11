import React, { useState } from "react";
import { GraphQLEditor } from "graphql-editor";
import { PassedSchema } from "graphql-editor";
import { food } from "../schema/food";

export const readonly = () => {
  const [mySchema, setMySchema] = useState<PassedSchema>({
    code: food,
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
        readonly
        path="readonly"
        setSchema={(props) => {
          setMySchema(props);
        }}
        schema={mySchema}
      />
    </div>
  );
};

readonly.description =
  "Part schema of a big delivery service Deliverer in readonly mode";
