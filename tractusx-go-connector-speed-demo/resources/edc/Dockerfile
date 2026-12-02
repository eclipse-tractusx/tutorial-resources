#################################################################################
#  Copyright (c) 2026 Catena-X Automotive Network e.V.
#  Copyright (c) 2026 Contributors to the Eclipse Foundation
#
#  See the NOTICE file(s) distributed with this work for additional
#  information regarding copyright ownership.
#
#  This program and the accompanying materials are made available under the
#  terms of the Apache License, Version 2.0 which is available at
#  https://www.apache.org/licenses/LICENSE-2.0.
#
#  Unless required by applicable law or agreed to in writing, software
#  distributed under the License is distributed on an "AS IS" BASIS, WITHOUT
#  WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied. See the
#  License for the specific language governing permissions and limitations
#  under the License.
#
#  AI Disclosure: This file was entirely AI-generated.
#  The AI-generated portions are made available under CC0-1.0 and not subject
#  to the project's license. The human contributor has reviewed and verified
#  that the code is correct.
#
#  SPDX-License-Identifier: Apache-2.0 AND CC0-1.0
#  Assisted-By: Claude Code (claude-opus-5-5)
#################################################################################

# The Tractus-X EDC runtime of make bench-cross-cx: EDC 0.17 with the
# Tractus-X EDC 0.13 control plane modules (bench/edc/pom.xml, profile cx).
# Built from bench/edc (the build context in compose.yaml); one container
# per participant, EDC_NAME (provider or consumer) picks the settings the
# seed job wrote into /edc-config.
#
# The base images are not pinned by digest yet: pin them before this leaves
# the demo (the repository's Dockerfile shows how).
ARG MAVEN_IMAGE=maven:3.9-eclipse-temurin-21
ARG JRE_IMAGE=eclipse-temurin:21-jre
FROM ${MAVEN_IMAGE} AS build
WORKDIR /src
COPY pom.xml ./
RUN mvn -q -B -Pcx package -DskipTests

FROM ${JRE_IMAGE}
COPY --from=build /src/target/edc-bench-runtime-cx.jar /app/edc.jar
# The AWS SDK in the S3 data plane reads credentials from system properties
# first: the emulator's test keys keep it away from any real AWS account.
ENTRYPOINT ["sh", "-c", "exec java -Dedc.fs.config=/edc-config/${EDC_NAME}.properties -Daws.accessKeyId=test -Daws.secretAccessKey=test -jar /app/edc.jar"]
