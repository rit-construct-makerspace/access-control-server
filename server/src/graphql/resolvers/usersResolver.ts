import * as UserRepo from "../../database/repositories/Users/UserRepository.js";
import * as ModuleRepo from "../../database/repositories/Training/ModuleRepository.js";
import * as HoldsRepo from "../../database/repositories/Holds/HoldsRepository.js";
import * as AccessCheckRepo from "../../database/repositories/Equipment/AccessChecksRepository.js";
import * as EquipmentRepo from "../../database/repositories/Equipment/EquipmentRepository.js";
import * as RoomRepo from "../../database/repositories/Rooms/RoomRepository.js";
import * as RestrictionRepo from "../../database/repositories/Restrictions/RestrictionsRepository.js";
import * as CurrencyAccountRepo from "../../database/repositories/Currency/CurrencyAccountsRepository.js";
import { createUnassocaitedAuditLog } from "../../database/repositories/AuditLogs/AuditLogRepository.js";
import { ApolloContext, CurrentUser } from "../../context.js";
import { getUsersFullName } from "../../database/repositories/Users/UserRepository.js";
import { getActiveTrainingHoldsByUser } from "../../database/repositories/Training/TrainingHoldsRespository.js";
import { getMakerspaceByID } from "../../database/repositories/Makerspaces/MakerspaceRespository.js";
import { EntityNotFound } from "../../EntityNotFound.js";
import { UserRow } from "../../database/knex/tables.js";
import { User } from "../../database/models/users/User.js";
import { GraphQLError } from "graphql";
import { getFile, isProfilePictureType } from "../../database/repositories/Files/FileRepository.js";
import { normalizePreferredName } from "../../users/preferredName.js";
import { getUserEmail } from "../../users/userEmail.js";
import { getSignupForm } from "../../database/repositories/SiteSettings/SignupFormRepository.js";
import { processSignupAnswers } from "../../signup/signupForm.js";
import { send_account_invite_email, send_forgot_id_email } from "../../integrations/email/email.js";
import { deleteUserCompletely } from "../../database/repositories/Users/UserDeletion.js";

const userDeletionEnabled = () => process.env.ALLOW_USER_DELETION === "true";

const UsersResolvers = {
  User: {
    // Unclaimed accounts have no username until they log in, so show their email instead
    username: (parent: { username?: string | null; email?: string | null }) => parent.username ?? parent.email ?? "",
    profilePicture: (parent: { profilePictureID?: string | null }) => parent.profilePictureID ?? null,

    //Map holds field to array of Holds
    holds: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return HoldsRepo.getHoldsByUser(Number(parent.id));
    },

    // Map restrictions field to array of Restricitons
    restrictions: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return RestrictionRepo.getRestrictionsByUserID(Number(parent.id))
    },

    //Map passedModules field to array of passed TrainingModules
    passedModules: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext) => {
      return ModuleRepo.getPassedModulesByUser(Number(parent.id));
    },

    //Map accessChecks to array of AccessChecks
    accessChecks: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return AccessCheckRepo.getAccessChecksByUserID(Number(parent.id));
    },

    //Map trainingHolds field to array of active TrainingHolds
    trainingHolds: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return getActiveTrainingHoldsByUser(Number(parent.id));
    },

    manager: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return UserRepo.getUserManagerPerms(Number(parent.id))
    },

    staff: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return UserRepo.getUserStaffPerms(Number(parent.id))
    },

    trainer: async (
      parent: { id: string },
      _args: any,
      _context: ApolloContext
    ) => {
      return UserRepo.getUserTrainerPerms(Number(parent.id))
    },

    currencyAccount: async (
      parent: UserRow,
      _args: any,
      { ifStaffOrSelf }: ApolloContext
    ) => {
      return ifStaffOrSelf(Number(parent.id), () => (CurrencyAccountRepo.getAccountByID(Number(parent.accountID))));
    },

    // Emails are only visible to the user themself and staff; everyone else just gets null
    email: (parent: UserRow, _args: any, { ifStaffOrSelf }: ApolloContext) => {
      try {
        return ifStaffOrSelf(Number(parent.id), () => getUserEmail(parent));
      } catch {
        return null;
      }
    }

  },

  Query: {
    /**
     * Fetch all users by search text
     * @argument searchText String to inclusively filter by related username, firstName, and lastName
     * @returns array of Users
     */
    users: async (
      _parent: any,
      args: { searchText: string },
      { isStaff }: ApolloContext) =>
      isStaff(async () => {
        const searchText = args.searchText ?? "";
        return await UserRepo.getUsers(searchText);
      }),

    /**
     * Fetch all users by search text with a limit of 100 users
     * @argument searchText String to inclusively filter by related username, firstName, and lastName
     * @returns array of Users
     */
    usersLimit: async (
      _parent: any,
      args: { searchText: string },
      { isTrainer }: ApolloContext) =>
      isTrainer(async () => {
        const searchText = args.searchText ?? "";
        return await UserRepo.getUsersLimit(searchText);
      }),

    /**
     * Fetch a user by ID
     * @argument id ID of the User
     * @returns User
     */
    user: async (
      _parent: any,
      args: { id: string },
      { ifAuthenticated }: ApolloContext) =>
      ifAuthenticated(async () => {
        return await UserRepo.getUserByID(Number(args.id));
      }),

    /**
     * Fetch the user for the current Apollo session
     * @returns User
     */
    userDeletionEnabled: () => userDeletionEnabled(),

    currentUser: async (
      _parent: any,
      _args: any,
      { user }: ApolloContext) => {
      return user;
    },

    /**
     * Check if the target user has been welcomed today
     * @param userID the user to check
     * @param roomID the room to check
     * @returns true if welcomed
     */

    isUserWelcomed: async (
      _parent: any,
      args: { userID: string, roomID: string },
      { ifStaffOrSelf }: ApolloContext) =>
      ifStaffOrSelf(Number(args.userID), async () => {
        const rawUser = await UserRepo.getUserByID(Number(args.userID))
        const fullUser = new User(rawUser)
        return await fullUser.wasWelcomedToday(Number(args.roomID));
      }),

    /**
     * Fetch the number of total users
     * @returns String JSON of {count: number}
     */
    numUsers: async (
      _parent: any,
      _args: any,
      { isStaff }: ApolloContext) =>
      isStaff(async () => {
        return await UserRepo.getNumUsers();
      }),

    /**
     * Fetch a user by search string for cardTagID or username
     * @argument value string for inclusive search
     * @returns User or undefined
     */
    userByUsernameorUID: async (
      _parent: any,
      args: { value: string },
      { isStaff }: ApolloContext) =>
      isStaff(async () => {
        return await UserRepo.getUserByUsernameOrUID(args.value);
      }),
  },

  Mutation: {
    deleteUser: async (
      _parent: any,
      args: { userID: string },
      { isAdmin }: ApolloContext) =>
      isAdmin(async (admin) => {
        if (!userDeletionEnabled()) {
          throw new GraphQLError("User deletion is not enabled on this server");
        }
        if (Number(args.userID) === Number(admin.id)) {
          throw new GraphQLError("You cannot delete your own account");
        }
        if (!(await UserRepo.getUserByID(Number(args.userID)))) {
          throw new EntityNotFound("User not found");
        }
        await deleteUserCompletely(Number(args.userID));
        return true;
      }),
    createUnclaimedUser: async (
      _parent: any,
      args: { email: string },
      { isStaff }: ApolloContext) =>
      isStaff(async () => {
        const email = args.email.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          throw new GraphQLError("Enter a valid email address");
        }
        if (await UserRepo.getUserByEmail(email)) {
          throw new GraphQLError("An account for that email already exists");
        }
        const user = await UserRepo.createUnclaimedUser(email);
        send_account_invite_email(email);
        return user;
      }),
    /**
     * Create a User
     * @argument firstName User's Preffered First Name
     * @argument lastName User's Last Name / Family Name
     * @argument username RIT ITS Username
     * @returns User
     * @throws GraphQLError if not MENTOR or STAFF or is on hold
     */
    createUser: async (
      _parent: any,
      args: {
        firstName: string;
        lastName: string;
        username: string;
      },
      { isStaff }: ApolloContext) =>
      isStaff(async () => {
        return await UserRepo.createUser(args);
      }),

    /**
     * Modify a User to complete other profile items
     * @argument userID ID of User to modify
     * @argument pronouns User's pronouns (ex: "They / Them")
     * @argument college User's College shorthand (ex: "KGCOE")
     * @argument expectedGraduation Expected Graduation Year and Semester (ex: "Summer 2028")
     * @returns User
     * @throws GraphQLError if not MENTOR or STAFF or is on hold. Allow if subject user is requesting user
     */
    updateStudentProfile: async (
      _: any,
      args: {
        userID: string;
        pronouns: string;
        college: string;
        expectedGraduation: string;
      },
      { ifStaffOrSelf }: ApolloContext) =>
      ifStaffOrSelf(Number(args.userID), async () => {
        return await UserRepo.updateStudentProfile({
          userID: Number(args.userID),
          pronouns: args.pronouns,
          college: args.college,
          expectedGraduation: args.expectedGraduation
        });
      }),

    /**
     * Finish a user's setup from the admin-configurable sign-up form
     * @argument userID ID of User to modify
     * @argument answers Answers keyed by sign-up form block id
     * @throws GraphQLError if the answers don't satisfy the form
     */
    submitSignupForm: async (
      _: any,
      args: { userID: string; answers: Record<string, unknown> },
      { ifStaffOrSelf }: ApolloContext) =>
      ifStaffOrSelf(Number(args.userID), async () => {
        const user = await UserRepo.getUserByID(Number(args.userID));
        const blocks = await getSignupForm();
        const result = processSignupAnswers(blocks, args.answers ?? {}, user.username ?? "");
        if (!result.ok) {
          throw new GraphQLError(result.message);
        }
        return await UserRepo.completeSignup({
          userID: user.id,
          profile: result.profile,
          answers: result.answers
        });
      }),

    /**
     * Modify a User's cardTagID
     * @argument userID ID of User to modify
     * @argument cardTagID New value
     * @returns User
     * @throws GraphQLError if not MENTOR or STAFF or is on hold
     */
    setCardTagID: async (
      _parent: any,
      args: { userID: string, cardTagID: string },
      { isStaff }: ApolloContext
    ) =>
      isStaff(async (executingUser: any) => {
        const userSubject = await UserRepo.setCardTagID(Number(args.userID), args.cardTagID);

        await createUnassocaitedAuditLog(
          `{user} updated {user}'s Card Tag ID.`,
          "admin",
          { id: executingUser.id, label: getUsersFullName(executingUser) },
          { id: userSubject.id, label: getUsersFullName(userSubject) }
        );
      }),

    /**
     * Modify a User's notes field
     * @argument userID ID of User to modify
     * @argument notes New value
     * @returns User
     * @throws GraphQLError if not MENTOR or STAFF or is on hold
     */
    setNotes: async (
      _parent: any,
      args: { userID: string, notes: string },
      { isStaff }: ApolloContext
    ) =>
      isStaff(async (_executingUser: any) => {
        const userSubject = await UserRepo.setNotes(Number(args.userID), args.notes);
        return userSubject;
      }),

    setUserPreferredName: async (
      _parent: any,
      args: { userID: string, preferredName?: string | null },
      { ifStaffOrSelf }: ApolloContext
    ) =>
      ifStaffOrSelf(Number(args.userID), async () => {
        const normalized = normalizePreferredName(args.preferredName);
        if (!normalized.ok) {
          throw new GraphQLError(normalized.message);
        }
        return await UserRepo.setPreferredName(Number(args.userID), normalized.value);
      }),

    setUserProfilePicture: async (
      _parent: any,
      args: { userID: string, fileID?: string | null },
      { ifStaffOrSelf }: ApolloContext
    ) =>
      ifStaffOrSelf(Number(args.userID), async () => {
        if (args.fileID !== undefined && args.fileID !== null) {
          const file = await getFile(args.fileID);
          if (!file || !isProfilePictureType(file.contentType)) {
            throw new GraphQLError("Profile pictures must be an uploaded PNG, JPEG, GIF or WebP image");
          }
        }
        return await UserRepo.setProfilePicture(Number(args.userID), args.fileID ?? null);
      }),

    /**
     * Set a User as Archived
     * @argument userID ID of User to modify
     * @returns User
     * @throws GraphQLError if not STAFF or is on hold 
     */
    archiveUser: async (
      _parent: any,
      args: { userID: string },
      { isManager }: ApolloContext
    ) =>
      isManager(
        async (user: any) => {

          const userSubject = await UserRepo.getUserByID(Number(args.userID));

          await createUnassocaitedAuditLog(
            `{user} archived {user}'s profile.`,
            "admin",
            { id: user.id, label: getUsersFullName(user) },
            { id: Number(args.userID), label: getUsersFullName(userSubject) }
          );

          return await UserRepo.archiveUser(Number(args.userID), true);
        }
      ),

    setUserAdmin: async (
      _parent: any,
      args: { userID: number, admin: boolean },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (user: CurrentUser) => {
      const target = await UserRepo.getUserByID(Number(args.userID));
      await createUnassocaitedAuditLog(
        `{user} ${args.admin ? "granted" : "revoked"} ADMIN access ${args.admin ? "to" : "from"} {user}`,
        "admin",
        { id: user.id, label: getUsersFullName(user) },
        { id: target.id, label: getUsersFullName(target) }
      );
      return await UserRepo.setUserAdmin(args.userID, args.admin);
    }),

    makeUserManager: async (
      _parent: any,
      args: { userID: number, makerspaceID: number },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (user: CurrentUser) => {
      const target = await UserRepo.getUserByID(args.userID);
      const makerspace = await getMakerspaceByID(args.makerspaceID);
      if (makerspace === undefined) {
        throw new EntityNotFound(`Makerspace ${args.makerspaceID} Not Found`);
      }
      await createUnassocaitedAuditLog(
        `{user} granted MANAGER access for {makerspace} to {user}`,
        "admin",
        { id: user.id, label: getUsersFullName(user) },
        { id: args.makerspaceID, label: makerspace.name },
        { id: args.userID, label: getUsersFullName(target) }
      );
      return await UserRepo.makeUserManager(args.userID, args.makerspaceID);
    }),

    makeUserStaff: async (
      _parent: any,
      args: { userID: number, makerspaceID: number },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async (user: CurrentUser) => {
      const target = await UserRepo.getUserByID(args.userID);
      const makerspace = await getMakerspaceByID(args.makerspaceID);
      if (makerspace === undefined) {
        throw new EntityNotFound(`Makerspace ${args.makerspaceID} Not Found`);
      }
      await createUnassocaitedAuditLog(
        `{user} granted STAFF access for {makerspace} to {user}`,
        "admin",
        { id: user.id, label: getUsersFullName(user) },
        { id: args.makerspaceID, label: makerspace.name },
        { id: args.userID, label: getUsersFullName(target) }
      );
      return await UserRepo.makeUserStaff(args.userID, args.makerspaceID);
    }),

    makeUserTrainer: async (
      _parent: any,
      args: { userID: number, equipmentID: number },
      { isManagerFor }: ApolloContext
    ) => {
      const equipment = await EquipmentRepo.getEquipmentByID(args.equipmentID);
      const room = await RoomRepo.getRoomByID(equipment.roomID);
      return await isManagerFor(room?.makerspaceID ?? -1, async (user: CurrentUser) => {
        const target = await UserRepo.getUserByID(args.userID);
        await createUnassocaitedAuditLog(
          `{user} granted TRAINER access for {equipment} to {user}`,
          "admin",
          { id: user.id, label: getUsersFullName(user) },
          { id: args.equipmentID, label: equipment.name },
          { id: args.userID, label: getUsersFullName(target) }
        );
        return await UserRepo.makeUserTrainer(args.userID, args.equipmentID);
      })
    },

    revokeUserManager: async (
      _parent: any,
      args: { userID: number, makerspaceID: number },
      { isAdmin }: ApolloContext
    ) => isAdmin(async (user: CurrentUser) => {
      const target = await UserRepo.getUserByID(args.userID);
      const makerspace = await getMakerspaceByID(args.makerspaceID);
      if (makerspace === undefined) {
        throw new EntityNotFound(`Makerspace ${args.makerspaceID} Not Found`);
      }
      await createUnassocaitedAuditLog(
        `{user} revoked MANAGER access for {makerspace} from {user}`,
        "admin",
        { id: user.id, label: getUsersFullName(user) },
        { id: args.makerspaceID, label: makerspace.name },
        { id: args.userID, label: getUsersFullName(target) }
      );
      return await UserRepo.revokeUserManager(args.userID, args.makerspaceID);
    }),

    revokeUserStaff: async (
      _parent: any,
      args: { userID: number, makerspaceID: number },
      { isManagerFor }: ApolloContext
    ) => isManagerFor(args.makerspaceID, async (user: CurrentUser) => {
      const target = await UserRepo.getUserByID(args.userID);
      const makerspace = await getMakerspaceByID(args.makerspaceID);
      if (makerspace === undefined) {
        throw new EntityNotFound(`Makerspace ${args.makerspaceID} Not Found`);
      }
      await createUnassocaitedAuditLog(
        `{user} revoked STAFF access for {makerspace} from {user}`,
        "admin",
        { id: user.id, label: getUsersFullName(user) },
        { id: args.makerspaceID, label: makerspace.name },
        { id: args.userID, label: getUsersFullName(target) }
      );
      return await UserRepo.revokeUserStaff(args.userID, args.makerspaceID);
    }),

    revokeUserTrainer: async (
      _parent: any,
      args: { userID: number, equipmentID: number },
      { isManagerFor }: ApolloContext
    ) => {
      const equipment = await EquipmentRepo.getEquipmentByID(args.equipmentID);
      const room = await RoomRepo.getRoomByID(equipment.roomID);
      return await isManagerFor(room?.makerspaceID ?? -1, async (user: CurrentUser) => {
        const target = await UserRepo.getUserByID(args.userID);
        await createUnassocaitedAuditLog(
          `{user} revoked TRAINER access for {equipment} from {user}`,
          "admin",
          { id: user.id, label: getUsersFullName(user) },
          { id: args.equipmentID, label: equipment.name },
          { id: args.userID, label: getUsersFullName(target) }
        );
        return await UserRepo.revokeUserTrainer(args.userID, args.equipmentID);
      })
    },

    forceArchiveUser: async (
      _parent: any,
      args: {
        userID: number,
        force: boolean | null
      },
      { isManager }: ApolloContext
    ) => {
      return await isManager(async () => {
        return await UserRepo.setForceArchive(args.userID, args.force);
      })
    },

    sendForgotIdEmail: async (
      _parent: any,
      args: { userID: string, makerspaceID: string },
      { isStaff }: ApolloContext
    ) => isStaff(async (executingUser: any) => {
      const target = await UserRepo.getUserByID(Number(args.userID));
      if (!target) throw new EntityNotFound("User not found");
      const makerspace = await getMakerspaceByID(Number(args.makerspaceID));
      if (!makerspace) throw new EntityNotFound("Makerspace not found");
      const result = await send_forgot_id_email(getUserEmail(target), target.firstName, makerspace.name);
      // Development mode reports status 500 without sending anything
      if (process.env.NODE_ENV !== "development" && result.status !== 200) {
        throw new GraphQLError("Failed to send the email");
      }
      await createUnassocaitedAuditLog(
        "{user} sent {user} a forgot ID reminder email.",
        "admin",
        { id: executingUser.id, label: getUsersFullName(executingUser) },
        { id: target.id, label: getUsersFullName(target) }
      );
      return true;
    })

  }
};

export default UsersResolvers;
