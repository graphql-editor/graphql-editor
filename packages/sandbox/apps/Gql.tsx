import React, { useState } from "react";
import { PassedSchema } from "graphql-editor";
import { food } from "../schema/food";
import { GraphQLGqlEditor } from "graphql-editor";

export const Gql = () => {
  const [mySchema] = useState<PassedSchema>({
    code: food,
    libraries: "",
    source: "outside",
  });
  const [gql, setGql] = useState("");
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
      <GraphQLGqlEditor gql={gql} setGql={(e) => setGql(e)} schema={mySchema} />
    </div>
  );
};

Gql.description = "GQL for part schema of a big delivery service Deliverer.";
