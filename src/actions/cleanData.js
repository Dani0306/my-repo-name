import {
  Fixture,
  Home,
  Overall,
  Away,
  Result,
  Leagues,
} from "../models/virtualModel.js";
import connect from "../../database.js";

(async () => {
  await connect();

  await Away.deleteMany();
  await Fixture.deleteMany();
  await Home.deleteMany();
  await Overall.deleteMany();
  await Result.deleteMany();
  await Leagues.deleteMany();

  console.log("Data removed!");
})();
