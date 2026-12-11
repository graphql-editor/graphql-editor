import React, { useState } from "react";
import { PassedSchema, GraphQLEditor } from "graphql-editor";
import { billabeeSchema } from "../schema/billabee";

export const withSchema = () => {
  const [mySchema, setMySchema] = useState<PassedSchema>({
    code: billabeeSchema,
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
        path="billabee"
        setSchema={(props) => {
          setMySchema(props);
        }}
        schema={mySchema}
      />
    </div>
  );
};

withSchema.description = "Part schema of a big delivery service Deliverer.";
