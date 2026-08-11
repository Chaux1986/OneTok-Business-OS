import "fastify";


declare module "fastify" {


  interface FastifyRequest {

    authUser?:
      {
        id: string;

        companyId: string;

        branchId: string | null;

        sessionId: string;

      };

  }


  interface FastifyInstance {

    authenticate(
      request: FastifyRequest,
    ): Promise<void>;

  }


}
