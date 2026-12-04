/**
 * @generated SignedSource<<0661a5fe6e890d2711f94dc1783d0de9>>
 * @lightSyntaxTransform
 * @nogrep
 */

/* tslint:disable */
/* eslint-disable */
// @ts-nocheck

import { ConcreteRequest } from 'relay-runtime';
export type TransactionCategoryType = "expense" | "income" | "investment" | "setup" | "transfer" | "%future added value";
export type transactionSearchSourcesCategoriesQuery$variables = {
  query: string;
};
export type transactionSearchSourcesCategoriesQuery$data = {
  readonly household: {
    readonly transactionCategories: {
      readonly edges: ReadonlyArray<{
        readonly node: {
          readonly icon: string;
          readonly id: string;
          readonly name: string;
          readonly type: TransactionCategoryType;
        } | null | undefined;
      } | null | undefined> | null | undefined;
    };
  };
};
export type transactionSearchSourcesCategoriesQuery = {
  response: transactionSearchSourcesCategoriesQuery$data;
  variables: transactionSearchSourcesCategoriesQuery$variables;
};

const node: ConcreteRequest = (function(){
var v0 = [
  {
    "defaultValue": null,
    "kind": "LocalArgument",
    "name": "query"
  }
],
v1 = {
  "alias": null,
  "args": null,
  "kind": "ScalarField",
  "name": "id",
  "storageKey": null
},
v2 = {
  "alias": null,
  "args": [
    {
      "kind": "Literal",
      "name": "first",
      "value": 20
    },
    {
      "fields": [
        {
          "kind": "Variable",
          "name": "nameContainsFold",
          "variableName": "query"
        }
      ],
      "kind": "ObjectValue",
      "name": "where"
    }
  ],
  "concreteType": "TransactionCategoryConnection",
  "kind": "LinkedField",
  "name": "transactionCategories",
  "plural": false,
  "selections": [
    {
      "alias": null,
      "args": null,
      "concreteType": "TransactionCategoryEdge",
      "kind": "LinkedField",
      "name": "edges",
      "plural": true,
      "selections": [
        {
          "alias": null,
          "args": null,
          "concreteType": "TransactionCategory",
          "kind": "LinkedField",
          "name": "node",
          "plural": false,
          "selections": [
            (v1/*: any*/),
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "name",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "type",
              "storageKey": null
            },
            {
              "alias": null,
              "args": null,
              "kind": "ScalarField",
              "name": "icon",
              "storageKey": null
            }
          ],
          "storageKey": null
        }
      ],
      "storageKey": null
    }
  ],
  "storageKey": null
};
return {
  "fragment": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Fragment",
    "metadata": null,
    "name": "transactionSearchSourcesCategoriesQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Household",
        "kind": "LinkedField",
        "name": "household",
        "plural": false,
        "selections": [
          (v2/*: any*/)
        ],
        "storageKey": null
      }
    ],
    "type": "Query",
    "abstractKey": null
  },
  "kind": "Request",
  "operation": {
    "argumentDefinitions": (v0/*: any*/),
    "kind": "Operation",
    "name": "transactionSearchSourcesCategoriesQuery",
    "selections": [
      {
        "alias": null,
        "args": null,
        "concreteType": "Household",
        "kind": "LinkedField",
        "name": "household",
        "plural": false,
        "selections": [
          (v2/*: any*/),
          (v1/*: any*/)
        ],
        "storageKey": null
      }
    ]
  },
  "params": {
    "cacheID": "b34ea811510060b8702d8a246a7fe4bf",
    "id": null,
    "metadata": {},
    "name": "transactionSearchSourcesCategoriesQuery",
    "operationKind": "query",
    "text": "query transactionSearchSourcesCategoriesQuery(\n  $query: String!\n) {\n  household {\n    transactionCategories(first: 20, where: {nameContainsFold: $query}) {\n      edges {\n        node {\n          id\n          name\n          type\n          icon\n        }\n      }\n    }\n    id\n  }\n}\n"
  }
};
})();

(node as any).hash = "01cf7cc0b661c5e4a116d909b34be5ee";

export default node;
