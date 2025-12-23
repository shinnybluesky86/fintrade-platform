// src/routes/activeusers.ts
import express from "express";
import mongoose from "mongoose";
import axios from "axios";
import { requireAdmin, AuthedAdminRequest } from "../middlewares/auth.js";
import Account from "../models/Account.js";

const router = express.Router();

// helper: normalize status coming from UI (CALL_BACK -> CALLBACK, etc.)
const normalizeStatus = (s: string) => {
  const n = s.replace(/_/g, "").toUpperCase();
  if (n === "CALLBACK") return "CALLBACK";
  if (n === "NOTINTERESTED") return "NOT_INTERESTED";
  if (n === "UNDERAGE") return "UNDER_AGE";
  if (n === "DENYREGISTRATION") return "DENY_REGISTRATION";
  return n;
};

/** -------------------------------------------------------------
 * GET /api/admin/active-users
 * Filters: searchBy + search, country, status (salesStatus), agent, signupDateFrom/To
 * Returns: rows, total (filtered), totalLiveUsersAllTime (ALL users with a live account)
 * ------------------------------------------------------------- */
router.get(
  "/active-users",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        search,
        searchBy,
        country,
        status,
        agent,
        signupDateFrom,
        signupDateTo,
        page = 1,
        pageSize = 50,
      } = req.query as any;

      // ✅ Call the backend API to get ALL users
      const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";
      
      try {
        const response = await axios.get(`${backendUrl}/api/users`, {
          params: {
            search,
            searchBy,
            country,
            status,
            agent,
            signupDateFrom,
            signupDateTo,
            page,
            pageSize,
          },
          timeout: 10000,
        });

        // Get the user rows from backend
        let rows = response.data.users || [];

        // Now enrich with account info from our admin database
        rows = await Promise.all(
          rows.map(async (user: any) => {
            try {
              // Find account info for this user
              const account = await Account.findOne({ userId: user._id });
              
              // Use accountId if exists, otherwise use the first 8 chars of user._id
              const displayId = account?.accountId || user._id.toString().substring(0, 8).toUpperCase();
              
              return {
                _id: account?._id?.toString() || user._id, // Use account MongoDB ID for lookups, fallback to user ID
                accountId: displayId, // Display ID (accountId or shortened userId)
                userId: user._id,
                online: false,
                type: account?.type || "Demo",
                ftd: "-",
                firstName: user.firstName || "-",
                lastName: user.lastName || "-",
                phone: user.phone || "-",
                email: user.email || "-",
                country: user.country || "-",
                salesStatus: user.salesStatus || "NEW",
                signupDate: user.createdAt,
                agent: user.agent || "No Agent",
                commentDate: "",
                ftdDate: "",
                depositId: "",
                history: 0,
                ip: "",
              };
            } catch (err) {
              console.error(`Error enriching user ${user._id}:`, err);
              const displayId = user._id.toString().substring(0, 8).toUpperCase();
              return {
                _id: user._id, // Use user ID if no account found
                accountId: displayId,
                userId: user._id,
                online: false,
                type: "Demo",
                ftd: "-",
                firstName: user.firstName || "-",
                lastName: user.lastName || "-",
                phone: user.phone || "-",
                email: user.email || "-",
                country: user.country || "-",
                salesStatus: user.salesStatus || "NEW",
                signupDate: user.createdAt,
                agent: user.agent || "No Agent",
                commentDate: "",
                ftdDate: "",
                depositId: "",
                history: 0,
                ip: "",
              };
            }
          })
        );

        // Get all-time live users count
        const allLiveUsers = await Account.distinct("userId", { type: "live" });
        const totalLiveUsersAllTime = allLiveUsers.length;

        res.json({
          success: true,
          total: response.data.total || rows.length,
          totalLiveUsersAllTime,
          rows,
        });
      } catch (backendError: any) {
        console.error("Backend API call failed:", backendError.message);
        // Fallback: return empty response
        res.json({
          success: true,
          total: 0,
          totalLiveUsersAllTime: 0,
          rows: [],
        });
      }
    } catch (err: any) {
      console.error("Active users fetch error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

/** ===== OTHER ENDPOINTS =====
 * 
/** -------------------------------------------------------------
 * GET /api/admin/active-users/neighbors/:accountId
 * Prev/Next within the same "Dashboard Users" dataset (type=live, sort by createdAt desc)
 * Accepts same filters as list (optional). Used by ClientManagement toolbar.
 * ------------------------------------------------------------- */
router.get(
  "/active-users/neighbors/:accountId",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        search,
        searchBy,
        country,
        status,
        agent,
        signupDateFrom,
        signupDateTo,
      } = req.query as any;

      const { accountId } = req.params;

      const pipeline: any[] = [{ $match: { type: "live" } }];

      pipeline.push({
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      });
      pipeline.push({ $unwind: "$user" });

      const matchStage: any = {};
      if (search && searchBy) {
        const regex = new RegExp(String(search), "i");
        switch (searchBy) {
          case "id":
            matchStage.accountId = regex;
            break;
          case "email":
            matchStage["user.email"] = regex;
            break;
          case "phone":
            matchStage["user.phone"] = regex;
            break;
          case "name":
            matchStage.$or = [
              { "user.firstName": regex },
              { "user.lastName": regex },
            ];
            break;
        }
      }
      if (country) matchStage["user.country"] = country;
      if (status) matchStage["user.salesStatus"] = normalizeStatus(status);
      if (agent) matchStage["user.agent"] = agent;
      if (signupDateFrom || signupDateTo) {
        const dateFilter: any = {};
        if (signupDateFrom) dateFilter.$gte = new Date(signupDateFrom);
        if (signupDateTo) {
          const toDate = new Date(signupDateTo);
          toDate.setHours(23, 59, 59, 999);
          dateFilter.$lte = toDate;
        }
        matchStage["user.createdAt"] = dateFilter;
      }
      if (Object.keys(matchStage).length > 0) {
        pipeline.push({ $match: matchStage });
      }

      pipeline.push({
        $project: {
          _id: 1,
          createdAt: 1,
          name: {
            $concat: [
              { $ifNull: ["$user.firstName", ""] },
              " ",
              { $ifNull: ["$user.lastName", ""] },
            ],
          },
        },
      });

      pipeline.push({ $sort: { createdAt: -1 } });

      const docs = await Account.aggregate(pipeline);
      const idx = docs.findIndex(
        (d: any) => String(d._id) === String(accountId)
      );

      if (idx === -1) {
        return res.json({
          success: true,
          prev: null,
          next: docs.length
            ? { id: String(docs[0]._id), name: docs[0].name }
            : null,
          index: -1,
          total: docs.length,
        });
      }

      const prev =
        idx > 0
          ? { id: String(docs[idx - 1]._id), name: docs[idx - 1].name }
          : null;
      const next =
        idx < docs.length - 1
          ? { id: String(docs[idx + 1]._id), name: docs[idx + 1].name }
          : null;

      res.json({
        success: true,
        prev,
        next,
        index: idx,
        total: docs.length,
      });
    } catch (err: any) {
      console.error("neighbors error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

/** -------------------------------------------------------------
 * GET /api/admin/active-users/find-one?search=&searchBy=
 * Returns first matching account _id (by same dataset & ordering).
 * Used by ClientManagement search bar.
 * ------------------------------------------------------------- */
router.get(
  "/active-users/find-one",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const {
        search,
        searchBy,
        country,
        status,
        agent,
        signupDateFrom,
        signupDateTo,
      } = req.query as any;

      const pipeline: any[] = [{ $match: { type: "live" } }];

      pipeline.push({
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user",
        },
      });
      pipeline.push({ $unwind: "$user" });

      const matchStage: any = {};
      if (search && searchBy) {
        const regex = new RegExp(String(search), "i");
        switch (searchBy) {
          case "id":
            matchStage.accountId = regex;
            break;
          case "email":
            matchStage["user.email"] = regex;
            break;
          case "phone":
            matchStage["user.phone"] = regex;
            break;
          case "name":
            matchStage.$or = [
              { "user.firstName": regex },
              { "user.lastName": regex },
            ];
            break;
        }
      }
      if (country) matchStage["user.country"] = country;
      if (status) matchStage["user.salesStatus"] = normalizeStatus(status);
      if (agent) matchStage["user.agent"] = agent;
      if (signupDateFrom || signupDateTo) {
        const dateFilter: any = {};
        if (signupDateFrom) dateFilter.$gte = new Date(signupDateFrom);
        if (signupDateTo) {
          const toDate = new Date(signupDateTo);
          toDate.setHours(23, 59, 59, 999);
          dateFilter.$lte = toDate;
        }
        matchStage["user.createdAt"] = dateFilter;
      }
      if (Object.keys(matchStage).length > 0) {
        pipeline.push({ $match: matchStage });
      }

      pipeline.push({ $project: { _id: 1, createdAt: 1 } });
      pipeline.push({ $sort: { createdAt: -1 } });
      pipeline.push({ $limit: 1 });

      const docs = await Account.aggregate(pipeline);
      if (!docs.length) {
        return res.status(404).json({ success: false, message: "Not found" });
      }
      return res.json({ success: true, id: String(docs[0]._id) });
    } catch (err: any) {
      console.error("find-one error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

/** -------------------------------------------------------------
 * PATCH /api/admin/active-users/bulk
 * Body: { userIds: string[], agent?: string, salesStatus?: string }
 * ------------------------------------------------------------- */
router.patch(
  "/active-users/bulk",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { userIds, agent, salesStatus } = req.body as {
        userIds: string[];
        agent?: string;
        salesStatus?: string;
      };

      if (!Array.isArray(userIds) || userIds.length === 0) {
        return res.status(400).json({ message: "userIds required" });
      }

      const update: any = {};
      if (agent) update.agent = agent;
      if (salesStatus) update.salesStatus = normalizeStatus(salesStatus);

      if (Object.keys(update).length === 0) {
        return res.status(400).json({ message: "Nothing to update" });
      }

      const ids = userIds
        .filter(Boolean)
        .map((id) => new mongoose.Types.ObjectId(id));

      const result = await User.updateMany(
        { _id: { $in: ids } },
        { $set: update }
      );

      res.json({ success: true, modified: result.modifiedCount });
    } catch (err: any) {
      console.error("Bulk update error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

/** -------------------------------------------------------------
 * PATCH /api/admin/active-users/:userId
 * Body: { agent?: string, salesStatus?: string }
 * Used by inline dropdowns in the table
 * ------------------------------------------------------------- */
router.patch(
  "/active-users/:userId",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { userId } = req.params as { userId: string };
      const { agent, salesStatus } = req.body as {
        agent?: string;
        salesStatus?: string;
      };

      const update: any = {};
      if (agent) update.agent = agent;
      if (salesStatus) update.salesStatus = normalizeStatus(salesStatus);

      if (Object.keys(update).length === 0) {
        return res.status(400).json({ message: "Nothing to update" });
      }

      const result = await User.updateOne(
        { _id: new mongoose.Types.ObjectId(userId) },
        { $set: update }
      );

      res.json({ success: true, modified: result.modifiedCount });
    } catch (err: any) {
      console.error("Row update error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

/** -------------------------------------------------------------
 * POST /api/admin/active-users/bulk-delete
 * Body: { accountIds: string[] }  // account document _ids from the table
 * Deletes the selected Account documents.
 * ------------------------------------------------------------- */
router.post(
  "/active-users/bulk-delete",
  requireAdmin,
  async (req: AuthedAdminRequest, res) => {
    try {
      const { accountIds } = req.body as { accountIds: string[] };

      if (!Array.isArray(accountIds) || accountIds.length === 0) {
        return res.status(400).json({ message: "accountIds required" });
      }

      const ids = accountIds
        .filter(Boolean)
        .map((id) => new mongoose.Types.ObjectId(id));

      const result = await Account.deleteMany({ _id: { $in: ids } });

      res.json({ success: true, deleted: result.deletedCount || 0 });
    } catch (err: any) {
      console.error("Bulk delete error:", err);
      res.status(500).json({ message: err.message || "Server error" });
    }
  }
);

export default router;
