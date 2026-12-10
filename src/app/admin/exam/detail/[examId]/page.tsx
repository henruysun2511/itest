"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Alert, Card, Spin } from "antd";
import http from "@/shares/utils/http";
import type { ApiResponse } from "@/shares/types/body";

type Option = { label: string; text: string };
type Question = { questionId: string; questionNumber: number; content: string; options?: (Option | string)[] };
type Group = { groupId: string; instruction?: string; questions: Question[] };
type Part = { partId: string; partIndex: number; content?: string; questionGroup: Group[] };
type Detail = { examId: string; title: string; parts: Part[] };

// Render parsed exam content through React text nodes, never raw HTML.
export default function ParsedExamDetailPage() {
  const { examId } = useParams<{ examId: string }>();
  const valid = typeof examId === "string" && /^[0-9a-f-]{36}$/i.test(examId);
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "parsed-exam-detail", examId],
    queryFn: async () => {
      const response = await http.get<ApiResponse<Detail>>("/exams/" + encodeURIComponent(examId) + "/detail");
      return response.data.data;
    },
    enabled: valid,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return (
    <main className="space-y-4 p-6">
      <Link href="/admin/exam/list" className="text-blue-700">Quay lại danh sách đề thi</Link>
      {!valid || isError ? <Alert type="error" message="Không thể xem nội dung đề thi" /> :
        isPending ? <Spin /> : !data ? <Alert type="warning" message="Không có dữ liệu đề thi" /> :
        <>
          <h1 className="text-2xl font-semibold">{data.title}</h1>
          {data.parts.map(part => (
            <Card key={part.partId} title={"Phần " + part.partIndex}>
              <p className="whitespace-pre-wrap">{part.content}</p>
              {part.questionGroup.map(group => (
                <section key={group.groupId} className="my-4 border-b pb-4">
                  <p className="whitespace-pre-wrap font-medium">{group.instruction}</p>
                  {group.questions.map(question => (
                    <div key={question.questionId} className="my-3">
                      <p className="whitespace-pre-wrap">Câu {question.questionNumber}. {question.content}</p>
                      <ul className="pl-6">
                        {(question.options ?? []).map((option, index) => (
                          <li key={index} className="whitespace-pre-wrap">
                            {typeof option === "string" ? option : option.label + ". " + option.text}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              ))}
            </Card>
          ))}
        </>
      }
    </main>
  );
}
