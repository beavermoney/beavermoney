-- Keep category names unique within their household and transaction type.
-- Create the replacement before removing the stricter index.
CREATE UNIQUE INDEX "transactioncategory_name_type_household_id" ON "transaction_categories" ("name", "type", "household_id");
DROP INDEX "transactioncategory_name_household_id";
